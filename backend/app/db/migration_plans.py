"""Read and write stored migration plans."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.assessments import ensure_user
from app.db.tables import MigrationPlanRow
from app.models.common import CurrentUser
from app.models.migration import MigrationPlan


def save_plan(session: Session, current_user: CurrentUser, plan: MigrationPlan) -> None:
    """Store the request and the plan JSON."""
    ensure_user(session, current_user)
    session.flush()
    session.add(
        MigrationPlanRow(
            id=plan.id,
            assessment_id=plan.request.assessment_id,
            request_json=plan.request.model_dump(mode="json"),
            plan_json=plan.model_dump(mode="json"),
            created_by=current_user.user_id,
            created_at=plan.created_at,
        )
    )
    session.commit()


def load_plan(session: Session, plan_id: str, current_user: CurrentUser) -> MigrationPlan | None:
    """The stored plan, or None when missing. Plans are shared by link, like assessments."""
    row = session.get(MigrationPlanRow, plan_id)
    if row is None:
        return None
    return MigrationPlan.model_validate(row.plan_json)


def latest_plan_for_assessment(session: Session, assessment_id: str, current_user: CurrentUser) -> MigrationPlan | None:
    """The caller's newest plan made from this assessment, else the newest plan anyone made from it."""
    statement = select(MigrationPlanRow).where(MigrationPlanRow.assessment_id == assessment_id).order_by(MigrationPlanRow.created_at.desc())
    newest_of_anyone: MigrationPlan | None = None
    for row in session.scalars(statement):
        if row.created_by == current_user.user_id:
            return MigrationPlan.model_validate(row.plan_json)
        if newest_of_anyone is None:
            newest_of_anyone = MigrationPlan.model_validate(row.plan_json)
    return newest_of_anyone
