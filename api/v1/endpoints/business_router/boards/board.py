from fastapi import APIRouter, Depends

from api.v1.depends import get_board_service
from schemas import *
from board.service import BoardService
router = APIRouter()

@router.get("/board", response_model = GetBoardResponse)
async def get_board_data(
        request_data: GetBoardRequest,
        service: BoardService =  Depends(get_board_service)
):
    return await service.get_board(board_request=request_data)

@router.post("/post", response_model = BoardResponse)
async def register_post(
        request_data:InsertRequest,
        service: BoardService = Depends(get_board_service)
):
    return await service.insert_post(insert_request=request_data)

@router.delete("/{post_id}", response_model = DeleteResponse)
async def delete_post(
        request_data:DeleteRequest,
        service: BoardService = Depends(get_board_service)
):
    return await service.delete_post(delete_request=request_data)

@router.patch("/{post_id}", response_model = UpdateResponse)
async def update_post(
        request_data: PostUpdateRequest,
        service: BoardService = Depends(get_board_service)
):
    return await service.update_post(update_request=request_data)