import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from internal.models.base import Base


class Session(Base):
    __tablename__ = "session"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    datetime = Column(DateTime, nullable=False, default=lambda: datetime.datetime.now())
    expire_at = Column(Integer, nullable=False)
    refresh_token_hash = Column(String(255), nullable=False, unique=True)
    revoked = Column(Boolean, nullable=False, default=False)

    user = relationship("User", back_populates="sessions")
