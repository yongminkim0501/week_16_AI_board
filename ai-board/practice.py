import sqlite3

conn = sqlite3.connect("board.db")

cursor = conn.cursor()

cursor.execute("SELECT title,author FROM posts WHERE id =2")

posts = cursor.fetchall()

print(posts)

conn.close()