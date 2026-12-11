from pydantic import BaseModel

class InsertRequest(BaseModel):
    status = True

class UpdateRequest(BaseModel):
    status = True

class DeleteRequest(BaseModel):
    status = True

class InsertResponse(BaseModel):
    status = True

class UpdateResponse(BaseModel):
    status = True

class DeleteResponse(BaseModel):
    status = True

class GetBoardRequest(BaseModel):
    status = True

class GetBoardResponse(BaseModel):
    status = True