from schemas import *

class BoardService:
    def __init__(self, repo):
        self.repo = repo

    def insert_post(self, insert_request: InsertRequest)->InsertResponse:
        result:InsertResponse = self.repo.insert_post(insert_request)
        return result

    def update_post(self, update_request: PostUpdateRequest)->UpdateResponse:
        result:UpdateResponse = self.repo.update_post(update_request)
        return result

    def delete_post(self, delete_request: DeleteRequest)->DeleteResponse:
        result:DeleteResponse = self.repo.delete_post(delete_request)
        return result

    def get_board(self, board_request: GetBoardRequest)->GetBoardResponse:
        result:GetBoardResponse = self.repo.get_all_board(board_request)
        return result