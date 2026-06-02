from sqlalchemy.orm import Session
from app.models.models import QuestionRequest, FAQ
from app.schemas.schemas import QuestionRequestCreate
from fastapi import HTTPException

def submit_request(data: QuestionRequestCreate, user_id: int | None, db: Session):
    req = QuestionRequest(**data.model_dump(), user_id=user_id, status="pending")
    db.add(req)
    db.commit()
    db.refresh(req)
    return req

def get_pending_requests(db: Session):
    return db.query(QuestionRequest).filter(QuestionRequest.status == "pending").all()

def get_my_requests(user_id: int, db: Session):
    return db.query(QuestionRequest).filter(QuestionRequest.user_id == user_id).all()

def approve_request(req_id: int, answer: str, db: Session):
    req = db.query(QuestionRequest).filter(QuestionRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Talep bulunamadı.")
    req.status = "approved"
    faq = FAQ(
        question=req.question,
        answer=answer,
        category_id=req.category_id,
        is_approved=True
    )
    db.add(faq)
    db.commit()
    return {"detail": "Onaylandı ve SSS'e eklendi."}

def reject_request(req_id: int, db: Session):
    req = db.query(QuestionRequest).filter(QuestionRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Talep bulunamadı.")
    req.status = "rejected"
    db.commit()
    return {"detail": "Reddedildi."}