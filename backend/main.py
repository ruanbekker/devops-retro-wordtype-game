from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3
from datetime import datetime
import uuid

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rooms = {}

class Score(BaseModel):
    name: str
    score: int

@app.post("/score")
def submit_score(score: Score):
    conn = sqlite3.connect("scores.db")
    c = conn.cursor()
    c.execute(
        "INSERT INTO leaderboard (name, score, country, created_at) VALUES (?, ?, ?, ?)",
        (score.name, score.score, "??", datetime.utcnow())
    )
    conn.commit()
    conn.close()
    return {"status": "ok"}


@app.get("/leaderboard")
def leaderboard():
    conn = sqlite3.connect("scores.db")
    c = conn.cursor()
    rows = c.execute("""
        SELECT name, score, country
        FROM leaderboard
        ORDER BY score DESC
        LIMIT 10
    """).fetchall()
    return rows


@app.websocket("/ws/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):
    await websocket.accept()

    if room_id not in rooms:
        rooms[room_id] = []

    rooms[room_id].append(websocket)

    try:
        while True:
            data = await websocket.receive_json()

            # Broadcast to everyone in room
            for client in rooms[room_id]:
                await client.send_json(data)

    except WebSocketDisconnect:
        rooms[room_id].remove(websocket)
