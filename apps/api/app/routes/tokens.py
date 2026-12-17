from typing import Annotated

from fastapi import APIRouter, Depends, Response
from sqlmodel import Session, col, select

from app.db import SessionDep, utcnow
from app.deps import Principal, SettingsDep, require_token_manager
from app.errors import AppError
from app.models import ApiToken, User
from app.schemas import ErrorResponse, OwnerOut, TokenCreate, TokenCreated, TokenOut
from app.services.tokens import mint

router = APIRouter(prefix="/api/v1/tokens", tags=["tokens"])

Manager = Annotated[Principal, Depends(require_token_manager)]


def _enabled(settings: SettingsDep) -> None:
    if not settings.tokens_enabled:
        raise AppError(404, "tokens_disabled", "API tokens are disabled on this server")


def _out(token: ApiToken, owner: User | None) -> TokenOut:
    return TokenOut(
        id=token.id,
        name=token.name,
        prefix=token.prefix,
        scopes=token.scopes.split(),
        owner=OwnerOut(id=owner.id, email=owner.email) if owner else None,
        created_at=token.created_at,
        expires_at=token.expires_at,
        last_used_at=token.last_used_at,
        revoked=token.revoked_at is not None,
    )


def _owner(session: Session, token: ApiToken) -> User | None:
    return session.get(User, token.owner_id) if token.owner_id else None


@router.post("", status_code=201, response_model=TokenCreated, dependencies=[Depends(_enabled)])
def create_token(body: TokenCreate, session: SessionDep, principal: Manager) -> TokenCreated:
    if body.expires_at is not None and body.expires_at <= utcnow():
        raise AppError(422, "validation_error", "expires_at must be in the future")
    secret, prefix, token_hash = mint("api")
    token = ApiToken(
        kind="api",
        owner_id=principal.user.id if principal.user else None,
        name=body.name,
        prefix=prefix,
        token_hash=token_hash,
        scopes=" ".join(sorted(set(body.scopes))),
        expires_at=body.expires_at,
    )
    session.add(token)
    session.commit()
    session.refresh(token)
    return TokenCreated(**_out(token, principal.user).model_dump(), token=secret)


@router.get("", response_model=list[TokenOut], dependencies=[Depends(_enabled)])
def list_tokens(session: SessionDep, principal: Manager) -> list[TokenOut]:
    stmt = select(ApiToken).where(ApiToken.kind == "api")
    if not principal.is_admin:
        stmt = stmt.where(ApiToken.owner_id == (principal.user.id if principal.user else None))
    tokens = session.exec(stmt.order_by(col(ApiToken.created_at).desc())).all()
    return [_out(t, _owner(session, t)) for t in tokens]


@router.delete(
    "/{token_id}",
    status_code=204,
    responses={404: {"model": ErrorResponse}},
    dependencies=[Depends(_enabled)],
)
def revoke_token(token_id: str, session: SessionDep, principal: Manager) -> Response:
    token = session.get(ApiToken, token_id)
    mine = token is not None and principal.user is not None and token.owner_id == principal.user.id
    if token is None or token.kind != "api" or not (principal.is_admin or mine):
        raise AppError(404, "token_not_found", "No such token")
    if token.revoked_at is None:
        token.revoked_at = utcnow()
        session.add(token)
        session.commit()
    return Response(status_code=204)
