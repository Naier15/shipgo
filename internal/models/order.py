from sqlalchemy import Column, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from .base import Base


class Order(Base):
    __tablename__ = "order"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    supplier_id = Column(Integer, ForeignKey("supplier.id"), nullable=False, index=True)
    supplier = relationship("Supplier", back_populates="orders")
    category_id = Column(Integer, ForeignKey("category.id"), nullable=False, index=True)
    category = relationship("Category", back_populates="orders")
    documents = relationship(
        "Document",
        back_populates="order",
        cascade="all, delete-orphan",
    )
