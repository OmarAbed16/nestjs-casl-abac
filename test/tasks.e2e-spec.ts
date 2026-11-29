import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { UsersService } from '../src/users/users.service.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  type Method = 'get' | 'post' | 'patch' | 'delete';
  type Row = [number | null, Method, string, object | null, number];
  const rows: Row[] = [
    [3, 'patch', '/tasks/1', { status: 'DONE' }, 200],
    [3, 'patch', '/tasks/2', { status: 'DONE' }, 403],
    [1, 'get', '/tasks', null, 200],
    [2, 'get', '/tasks', null, 200],
    [3, 'get', '/tasks', null, 200],
    [4, 'get', '/tasks', null, 200],
    [null, 'get', '/tasks', null, 401],
    [1, 'get', '/tasks/1', null, 200],
    [2, 'get', '/tasks/1', null, 200],
    [3, 'get', '/tasks/1', null, 200],
    [4, 'get', '/tasks/1', null, 404],
    [null, 'get', '/tasks/1', null, 401],
    [1, 'patch', '/tasks/1', { status: 'DONE' }, 200],
    [2, 'patch', '/tasks/1', { status: 'DONE' }, 200],
    [4, 'patch', '/tasks/1', { status: 'DONE' }, 404],
    [null, 'patch', '/tasks/1', { status: 'DONE' }, 401],
    [1, 'patch', '/tasks/2', { status: 'DONE' }, 200],
    [2, 'patch', '/tasks/2', { status: 'DONE' }, 200],
    [4, 'patch', '/tasks/2', { status: 'DONE' }, 404],
    [null, 'patch', '/tasks/2', { status: 'DONE' }, 401],
    [1, 'patch', '/tasks/1', { assigneeId: 2 }, 200],
    [2, 'patch', '/tasks/1', { assigneeId: 2 }, 200],
    [3, 'patch', '/tasks/1', { assigneeId: 2 }, 403],
    [4, 'patch', '/tasks/1', { assigneeId: 2 }, 404],
    [null, 'patch', '/tasks/1', { assigneeId: 2 }, 401],
    [1, 'patch', '/tasks/3', { status: 'DONE' }, 200],
    [2, 'patch', '/tasks/3', { status: 'DONE' }, 403],
    [3, 'patch', '/tasks/3', { status: 'DONE' }, 403],
    [4, 'patch', '/tasks/3', { status: 'DONE' }, 404],
    [null, 'patch', '/tasks/3', { status: 'DONE' }, 401],
    [1, 'patch', '/tasks/1', { projectId: 2 }, 400],
    [2, 'patch', '/tasks/1', { projectId: 2 }, 400],
    [3, 'patch', '/tasks/1', { projectId: 2 }, 400],
    [4, 'patch', '/tasks/1', { projectId: 2 }, 400],
    [null, 'patch', '/tasks/1', { projectId: 2 }, 401],
    [1, 'post', '/tasks', { title: 'x', projectId: 1 }, 201],
    [2, 'post', '/tasks', { title: 'x', projectId: 1 }, 201],
    [3, 'post', '/tasks', { title: 'x', projectId: 1 }, 403],
    [4, 'post', '/tasks', { title: 'x', projectId: 1 }, 403],
    [null, 'post', '/tasks', { title: 'x', projectId: 1 }, 401],
    [1, 'delete', '/tasks/2', null, 200],
    [2, 'delete', '/tasks/2', null, 200],
    [3, 'delete', '/tasks/2', null, 403],
    [4, 'delete', '/tasks/2', null, 404],
    [null, 'delete', '/tasks/2', null, 401],
    [1, 'delete', '/tasks/3', null, 200],
    [2, 'delete', '/tasks/3', null, 403],
    [3, 'delete', '/tasks/3', null, 403],
    [4, 'delete', '/tasks/3', null, 404],
    [null, 'delete', '/tasks/3', null, 401],
    [1, 'get', '/reports/stats', null, 403],
    [2, 'get', '/reports/stats', null, 403],
    [3, 'get', '/reports/stats', null, 403],
    [4, 'get', '/reports/stats', null, 403],
    [null, 'get', '/reports/stats', null, 401],
  ];

  it.each(rows)('user %s: %s %s %j', async (id, method, url, body, status) => {
    let req = request(app.getHttpServer())[method](url);
    if (id) req = req.set('x-user-id', String(id));
    if (body) req = req.send(body);
    const res = await req;
    expect(res.status).toBe(status);
  });

  const lists: [number, number[]][] = [
    [1, [1, 2, 3, 4]],
    [2, [1, 2, 3]],
    [3, [1, 2, 3]],
    [4, [4]],
  ];

  it.each(lists)('user %s sees tasks %j', async (id, ids) => {
    const res = await request(app.getHttpServer())
      .get('/tasks')
      .set('x-user-id', String(id));
    expect(res.body.map((t: { id: number }) => t.id)).toEqual(ids);
  });

  it.each(['abc', '99'])('x-user-id %s gives 401', async (header) => {
    const res = await request(app.getHttpServer())
      .get('/tasks')
      .set('x-user-id', header);
    expect(res.status).toBe(401);
  });

  it('a mixed body changes nothing', async () => {
    const api = request(app.getHttpServer());
    const patch = await api
      .patch('/tasks/1')
      .set('x-user-id', '3')
      .send({ status: 'DONE', assigneeId: 2 });
    expect(patch.status).toBe(403);
    const res = await api.get('/tasks/1').set('x-user-id', '3');
    expect(res.body.status).toBe('TODO');
    expect(res.body.assigneeId).toBe(3);
  });

  it('hidden and missing look the same', async () => {
    const api = request(app.getHttpServer());
    const hidden = await api.get('/tasks/1').set('x-user-id', '4');
    const missing = await api.get('/tasks/999').set('x-user-id', '4');
    expect(hidden.status).toBe(404);
    expect(hidden.body).toEqual(missing.body);
  });

  it('a demoted admin gets 403', async () => {
    const api = request(app.getHttpServer());
    await api.get('/tasks').set('x-user-id', '1');
    app.get(UsersService).setRole(1, 'MEMBER');
    const del = await api.delete('/tasks/4').set('x-user-id', '1');
    expect(del.status).toBe(403);
    const list = await api.get('/tasks').set('x-user-id', '1');
    expect(list.status).toBe(200);
    expect(list.body).toEqual([]);
  });

  afterEach(async () => {
    await app.close();
  });
});
