from fastapi import APIRouter

from app.db import SessionDep
from app.deps import PrincipalDep, SettingsDep
from app.schemas import AuthInfo, Features
from app.services.users import user_out

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def features_for(settings: SettingsDep) -> Features:
    return Features(
        tokens=settings.tokens_enabled,
        google=settings.google_enabled,
        guest_links=settings.guest_links_enabled,
        dev_login=settings.dev_login_enabled,
        public_base_url=settings.public_base_url,
    )


@router.get("/features", response_model=Features)
def features(settings: SettingsDep) -> Features:
    return features_for(settings)


@router.get("/me", response_model=AuthInfo)
def me(principal: PrincipalDep, settings: SettingsDep, session: SessionDep) -> AuthInfo:
    user = principal.user
    return AuthInfo(
        kind=principal.kind,
        user=user_out(session, user) if user else None,
        scopes=sorted(principal.scopes),
        is_admin=principal.is_admin,
        expires_at=principal.expires_at,
        features=features_for(settings),
    )
