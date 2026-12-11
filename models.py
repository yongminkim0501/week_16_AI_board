# show-gy-backend/models.py
import os
if os.getenv("ENV", "local") == "production":
    from database.mariadb_session import Base
from sqlalchemy import Column, ForeignKey, JSON
from sqlalchemy.dialects.mysql import INTEGER, VARCHAR
from sqlalchemy.orm import relationship

class TagItem(Base):
    __tablename__ = "BoardTag"

    id = Column(INTEGER(unsigned=True), primary_key=True, autoincrement=True)
    data = Column(JSON, nullable=True)  # 리스트 저장 (MySQL 5.7 이상)

    boards = relationship("BoardItem", back_populates="tag")


class BoardItem(Base):
    __tablename__ = "BoardItem"

    id = Column(INTEGER(unsigned=True), primary_key=True, autoincrement=True)
    title = Column(VARCHAR(20), nullable=False, index=True)
    board_data = Column(VARCHAR(20), nullable=False, index=True)
    tag_id = Column(INTEGER(unsigned=True), ForeignKey("BoardTag.id"), nullable=True, index=True)

    tag = relationship("TagItem", back_populates="boards")
    incorrects = relationship("IncorrectItem", back_populates="board", cascade="all, delete-orphan")


class IncorrectItem(Base):
    __tablename__ = "Incorrect"

    id = Column(INTEGER(unsigned=True), primary_key=True, autoincrement=True)
    board_id = Column(INTEGER(unsigned=True), ForeignKey("BoardItem.id", ondelete="CASCADE"), nullable=False, index=True)
    tag_id = Column(INTEGER(unsigned=True), ForeignKey("BoardTag.id"), nullable=True, index=True)
    data = Column(JSON, nullable=False)

    board = relationship("BoardItem", back_populates="incorrects")
    tag = relationship("TagItem")