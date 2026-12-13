import sqlite3

conn = sqlite3.connect("board.db")

cursor = conn.cursor()

cursor.execute("""
    INSERT INTO posts (title, body, author)
    VALUES (?, ?, ?)
""", ("RAG 공부", "RAG를 공부하고 있습니다.", "student01"))

conn.commit()

cursor.execute("SELECT * FROM posts")

posts = cursor.fetchall()

print("전체 게시글: ", posts)

cursor.execute("SELECT * FROM posts WHERE id = ?", (1, ))

post = cursor.fetchone()

print("특정 게시글:" ,post)

conn.close()