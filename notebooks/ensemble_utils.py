import numpy as np
from scipy.special import logit, expit

# Monkey-patch CatBoostClassifier para compatibilidad con sklearn 1.6+
try:
    from catboost import CatBoostClassifier
    if not hasattr(CatBoostClassifier, '__sklearn_tags__'):
        from sklearn.utils._tags import get_tags
        from sklearn.ensemble import RandomForestClassifier
        dummy_rf = RandomForestClassifier()
        CatBoostClassifier.__sklearn_tags__ = lambda self: get_tags(dummy_rf)
except ImportError:
    pass


class HybridCalibratedModel:
    """Combina calibración Sigmoidal (Platt) e Isotónica para probabilidades suaves y bien calibradas."""
    def __init__(self, cal_sig, cal_iso, w_sig=0.65):
        self.cal_sig = cal_sig
        self.cal_iso = cal_iso
        self.w_sig = w_sig
        self.calibrated_classifiers_ = getattr(cal_sig, 'calibrated_classifiers_', [])

    @property
    def estimator(self):
        if self.calibrated_classifiers_:
            return self.calibrated_classifiers_[0].estimator
        return None

    def predict_proba(self, X):
        p_sig = self.cal_sig.predict_proba(X)[:, 1]
        p_iso = self.cal_iso.predict_proba(X)[:, 1]
        p = self.w_sig * p_sig + (1.0 - self.w_sig) * p_iso
        return np.vstack([1.0 - p, p]).T


class SoftVotingEnsemble:
    """Ensemble ponderado con soporte para explicabilidad SHAP y calibración jerárquica."""
    def __init__(self, models, weights=None):
        self.models = models
        if weights is not None:
            w = np.asarray(weights, dtype=float)
            self.weights = (w / w.sum()).tolist()
        else:
            self.weights = [1.0 / len(models)] * len(models)

        xgb_m = self.models.get('XGBoost', next(iter(self.models.values())))
        if hasattr(xgb_m, 'calibrated_classifiers_') and xgb_m.calibrated_classifiers_:
            self.calibrated_classifiers_ = xgb_m.calibrated_classifiers_
        else:
            self.calibrated_classifiers_ = [xgb_m]

    def predict_proba(self, X):
        probs = []
        for name, model in self.models.items():
            p = model.predict_proba(X)[:, 1]
            probs.append(p)
        weighted_probs = np.average(probs, axis=0, weights=self.weights)
        return np.vstack([1.0 - weighted_probs, weighted_probs]).T
