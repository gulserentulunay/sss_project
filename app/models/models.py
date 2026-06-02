from sqlalchemy import Column, Integer, String, Boolean, Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.database import Base

class User(Base):
    __tablename__ = "users"
    id            = Column(Integer, primary_key=True, index=True)
    username      = Column(String(50), unique=True, index=True, nullable=False)
    email         = Column(String(100), unique=True, index=True, nullable=False)
    full_name     = Column(String(100), default="")
    hashed_password = Column(String(200), nullable=False)
    is_admin      = Column(Boolean, default=False)
    created_at    = Column(DateTime, default=datetime.utcnow)

    faqs          = relationship("FAQ", back_populates="author")
    requests      = relationship("QuestionRequest", back_populates="user")
    favorites     = relationship("Favorite", back_populates="user")


class Category(Base):
    __tablename__ = "categories"
    id   = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    icon = Column(String(10), default="📁")

    faqs = relationship("FAQ", back_populates="category")


class FAQ(Base):
    __tablename__ = "faqs"
    id          = Column(Integer, primary_key=True, index=True)
    question    = Column(Text, nullable=False)
    answer      = Column(Text, nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    author_id   = Column(Integer, ForeignKey("users.id"), nullable=True)
    is_approved = Column(Boolean, default=True)
    view_count  = Column(Integer, default=0)
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    category  = relationship("Category", back_populates="faqs")
    author    = relationship("User", back_populates="faqs")
    favorites = relationship("Favorite", back_populates="faq")


class QuestionRequest(Base):
    __tablename__ = "question_requests"
    id         = Column(Integer, primary_key=True, index=True)
    question   = Column(Text, nullable=False)
    context    = Column(Text, default="")
    user_id    = Column(Integer, ForeignKey("users.id"), nullable=False)
    status     = Column(String(20), default="pending")   # pending | approved | rejected
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="requests")


class Favorite(Base):
    __tablename__ = "favorites"
    id      = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    faq_id  = Column(Integer, ForeignKey("faqs.id"), nullable=False)

    user = relationship("User", back_populates="favorites")
    faq  = relationship("FAQ", back_populates="favorites")