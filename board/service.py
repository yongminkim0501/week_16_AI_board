from board.schema import *

class BoardService:
    def __init__(self, board_repo):
        self.repo = board_repo

    def insert_post(self, insert_request: InsertRequest)->InsertResponse:
        result:InsertResponse = self.repo.insert_post(insert_request)
        return result

    def update_post(self, update_request: UpdateRequest)->UpdateResponse:
        result:UpdateResponse = self.repo.update_post(update_request)
        return result

    def delete_post(self, delete_request: DeleteRequest)->DeleteResponse:
        result:DeleteResponse = self.repo.delete_post(delete_request)
        return result
