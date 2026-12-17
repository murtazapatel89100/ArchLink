from fastapi import APIRouter

from app.deps import PrincipalDep, SettingsDep
from app.schemas import AuthInfo, Features, UserOut

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def features_for(settings: SettingsDep) -> Features:
    return Features(
        tokens=settings.tokens_enabled,
        google=settings.google_enabled,
        guest_links=settings.guest_links_enabled,
        dev_login=settings.dev_login_enabled,
    )


@router.get("/features", response_model=Features)
def features(settings: SettingsDep) -> Features:
    return features_for(settings)


@router.get("/me", response_model=AuthInfo)
def me(principal: PrincipalDep, settings: SettingsDep) -> AuthInfo:
    user = principal.user
    return AuthInfo(
        kind=principal.kind,
        user=UserOut(
            id=user.id,
            email=user.email,
            name=user.name,
            avatar_url=user.avatar_url,
            role=user.role,
            created_at=user.created_at,
            last_login_at=user.last_login_at,
            disabled=user.disabled_at is not None,
        )
        if user
        else None,
        scopes=sorted(principal.scopes),
        is_admin=principal.is_admin,
        expires_at=principal.expires_at,
        features=features_for(settings),
    )
