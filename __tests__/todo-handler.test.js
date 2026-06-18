const express = require('express');
const request = require('supertest');

// DB接続をモックしてテスト時に実DBへの接続を防ぐ
jest.mock('../src/database/connection', () => ({ query: jest.fn() }));
const db = require('../src/database/connection');
const todoHandler = require('../src/api/todo-handler');

const app = express();
app.use(express.json());
app.use('/todos', todoHandler);

beforeEach(() => {
  jest.clearAllMocks();
});

// --- GET /todos ---
describe('GET /todos', () => {
  test('全件返す', async () => {
    const rows = [
      { id: 1, title: 'Buy milk', completed: false },
      { id: 2, title: 'Walk dog', completed: true },
    ];
    db.query.mockResolvedValue({ rows });

    const res = await request(app).get('/todos');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
    expect(db.query).toHaveBeenCalledWith(
      'SELECT * FROM todos  ORDER BY created_at DESC',
      []
    );
  });

  test('?q=milk で部分一致検索する', async () => {
    const rows = [{ id: 1, title: 'Buy milk', completed: false }];
    db.query.mockResolvedValue({ rows });

    const res = await request(app).get('/todos?q=milk');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
    expect(db.query).toHaveBeenCalledWith(
      'SELECT * FROM todos WHERE title ILIKE $1 ORDER BY created_at DESC',
      ['%milk%']
    );
  });

  test('?q=MILK で大文字・小文字を区別しない検索ができる', async () => {
    db.query.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/todos?q=MILK');
    expect(res.status).toBe(200);
    expect(db.query).toHaveBeenCalledWith(
      'SELECT * FROM todos WHERE title ILIKE $1 ORDER BY created_at DESC',
      ['%MILK%']
    );
  });

  test('?q= （空文字）の場合は全件返す', async () => {
    db.query.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/todos?q=');
    expect(res.status).toBe(200);
    expect(db.query).toHaveBeenCalledWith(
      'SELECT * FROM todos  ORDER BY created_at DESC',
      []
    );
  });

  test('?completed=true で完了フィルタができる', async () => {
    db.query.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/todos?completed=true');
    expect(res.status).toBe(200);
    expect(db.query).toHaveBeenCalledWith(
      'SELECT * FROM todos WHERE completed = $1 ORDER BY created_at DESC',
      [true]
    );
  });

  test('?q=milk&completed=false で複合検索ができる', async () => {
    db.query.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/todos?q=milk&completed=false');
    expect(res.status).toBe(200);
    expect(db.query).toHaveBeenCalledWith(
      'SELECT * FROM todos WHERE title ILIKE $1 AND completed = $2 ORDER BY created_at DESC',
      ['%milk%', false]
    );
  });

  test('DBエラー時に500を返す', async () => {
    db.query.mockRejectedValue(new Error('DB error'));

    const res = await request(app).get('/todos');
    expect(res.status).toBe(500);
  });
});

// --- GET /todos/:id ---
describe('GET /todos/:id', () => {
  test('指定IDのTODOを返す', async () => {
    const row = { id: 1, title: 'Buy milk', completed: false };
    db.query.mockResolvedValue({ rows: [row] });

    const res = await request(app).get('/todos/1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(row);
  });

  test('存在しないIDは404を返す', async () => {
    db.query.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/todos/999');
    expect(res.status).toBe(404);
  });
});

// --- POST /todos ---
describe('POST /todos', () => {
  test('新しいTODOを作成して201を返す', async () => {
    const row = { id: 1, title: 'Buy milk', completed: false };
    db.query.mockResolvedValue({ rows: [row] });

    const res = await request(app)
      .post('/todos')
      .send({ title: 'Buy milk' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual(row);
  });

  test('titleが空の場合400を返す', async () => {
    const res = await request(app)
      .post('/todos')
      .send({ title: '' });
    expect(res.status).toBe(400);
  });

  test('titleがない場合400を返す', async () => {
    const res = await request(app)
      .post('/todos')
      .send({});
    expect(res.status).toBe(400);
  });
});

// --- PATCH /todos/:id ---
describe('PATCH /todos/:id', () => {
  test('TODOを更新して200を返す', async () => {
    const existing = { id: 1, title: 'Buy milk', completed: false };
    const updated  = { id: 1, title: 'Buy milk', completed: true };
    db.query
      .mockResolvedValueOnce({ rows: [existing] })
      .mockResolvedValueOnce({ rows: [updated] });

    const res = await request(app)
      .patch('/todos/1')
      .send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });

  test('更新フィールドがない場合400を返す', async () => {
    const res = await request(app)
      .patch('/todos/1')
      .send({});
    expect(res.status).toBe(400);
  });

  test('存在しないIDは404を返す', async () => {
    db.query.mockResolvedValue({ rows: [] });

    const res = await request(app)
      .patch('/todos/999')
      .send({ completed: true });
    expect(res.status).toBe(404);
  });
});

// --- DELETE /todos/:id ---
describe('DELETE /todos/:id', () => {
  test('TODOを削除して204を返す', async () => {
    db.query.mockResolvedValue({ rowCount: 1 });

    const res = await request(app).delete('/todos/1');
    expect(res.status).toBe(204);
  });

  test('存在しないIDは404を返す', async () => {
    db.query.mockResolvedValue({ rowCount: 0 });

    const res = await request(app).delete('/todos/999');
    expect(res.status).toBe(404);
  });
});
