import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer
from sqlalchemy.orm import relationship

from internal.models.base import Base


class Session(Base):
    __tablename__ = "session"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    datetime = Column(DateTime, nullable=False, default=lambda: datetime.datetime.now())

    user = relationship("User", back_populates="sessions")
