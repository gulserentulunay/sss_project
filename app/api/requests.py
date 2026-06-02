from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.db.database import get_db
from app.models.models import QuestionRequest, FAQ
from app.schemas.schemas import QuestionRequestCreate, QuestionRequestOut
from app.api.deps import require_user, require_admin

router = APIRouter(prefix="/api/requests", tags=["Requests"])


@router.get("", response_model=List[QuestionRequestOut])
def list_requests(db: Session = Depends(get_db), _=Depends(require_admin)):
    return db.query(QuestionRequest).order_by(QuestionRequest.created_at.desc()).all()


@router.post("", response_model=QuestionRequestOut)
def create_request(data: QuestionRequestCreate, db: Session = Depends(get_db), current_user=Depends(require_user)):
    req = QuestionRequest(question=data.question, context=data.context, user_id=current_user.id)
    db.add(req)
    db.commit()
    db.refresh(req)
    return req


@router.post("/{req_id}/approve")
def approve_request(req_id: int, db: Session = Depends(get_db), current_user=Depends(require_admin)):
    req = db.query(QuestionRequest).filter(QuestionRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Talep bulunamadı")
    faq = FAQ(
        question=req.question,
        answer="Bu soru yakında yanıtlanacaktır.",
        author_id=current_user.id,
        is_approved=True
    )
    db.add(faq)
    req.status = "approved"
    db.commit()
    return {"message": "Talep onaylandı", "faq_id": faq.id}


@router.delete("/{req_id}")
def reject_request(req_id: int, db: Session = Depends(get_db), _=Depends(require_admin)):
    req = db.query(QuestionRequest).filter(QuestionRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Talep bulunamadı")
    req.status = "rejected"
    db.commit()
    return {"message": "Talep reddedildi"}