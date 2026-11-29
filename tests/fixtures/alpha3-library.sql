BEGIN TRANSACTION;
CREATE TABLE jobs(
              id TEXT PRIMARY KEY, recording_id TEXT NOT NULL REFERENCES recordings,
              state TEXT NOT NULL, error TEXT NOT NULL DEFAULT '', run_id TEXT, created_at TEXT NOT NULL);
CREATE TABLE minutes(
              recording_id TEXT NOT NULL REFERENCES recordings, revision INTEGER NOT NULL,
              author TEXT NOT NULL, created_at TEXT NOT NULL, body TEXT NOT NULL,
              PRIMARY KEY(recording_id,revision));
INSERT INTO "minutes" VALUES('9fbe577b08cd484db70789ee41c21f5c',1,'agent','2026-11-29T04:44:15.138100+00:00','{"author":"agent","blocks":[{"evidence":[{"end":2.0,"index":0,"start":0.0,"text":"先试用一周。"}],"id":"summary","text":"决定先试用。","title":"总结","type":"summary"},{"evidence":[{"end":2.0,"index":0,"start":0.0,"text":"先试用一周。"}],"id":"chapter","text":"计划试用一周。","title":"试用时间","type":"chapter"}],"created_at":"2026-11-29T04:44:15.138100+00:00","recording_id":"9fbe577b08cd484db70789ee41c21f5c","revision":1,"schema_version":1,"scope":{"end":2.0,"kind":"full","start":0.0},"source_run_id":"63824f235cca4c4eb148a1745ff84769","source_sha256":"20eaebffe1816e0ffa6f7f854f5ef4ea80d5349faaf0ce1fec1b713e7fde58fa","transcript_sha256":"665daf191c3ed361e8017050f004495c8231572e1e8d5bc1a0e2444429ff8875"}');
INSERT INTO "minutes" VALUES('9fbe577b08cd484db70789ee41c21f5c',2,'user','2026-11-29T04:44:15.140896+00:00','{"author":"user","blocks":[{"evidence":[{"end":2.0,"index":0,"start":0.0,"text":"先试用一周。"}],"id":"summary","text":"已确认试用一周。","title":"总结","type":"summary"},{"evidence":[{"end":2.0,"index":0,"start":0.0,"text":"先试用一周。"}],"id":"chapter","text":"计划试用一周。","title":"试用时间","type":"chapter"}],"created_at":"2026-11-29T04:44:15.140896+00:00","recording_id":"9fbe577b08cd484db70789ee41c21f5c","revision":2,"schema_version":1,"scope":{"end":2.0,"kind":"full","start":0.0},"source_run_id":"63824f235cca4c4eb148a1745ff84769","source_sha256":"20eaebffe1816e0ffa6f7f854f5ef4ea80d5349faaf0ce1fec1b713e7fde58fa","transcript_sha256":"665daf191c3ed361e8017050f004495c8231572e1e8d5bc1a0e2444429ff8875"}');
CREATE TABLE recordings(
              id TEXT PRIMARY KEY, title TEXT NOT NULL, date TEXT NOT NULL, duration REAL NOT NULL,
              sha TEXT NOT NULL UNIQUE, asset TEXT NOT NULL, created_at TEXT NOT NULL);
INSERT INTO "recordings" VALUES('9fbe577b08cd484db70789ee41c21f5c','升级测试录音','2026-01-15',2.0,'20eaebffe1816e0ffa6f7f854f5ef4ea80d5349faaf0ce1fec1b713e7fde58fa','20eaebffe1816e0ffa6f7f854f5ef4ea80d5349faaf0ce1fec1b713e7fde58fa.wav','2026-11-29T04:44:15.131791+00:00');
CREATE TABLE runs(
              id TEXT PRIMARY KEY, recording_id TEXT NOT NULL REFERENCES recordings,
              source_sha TEXT NOT NULL, transcript_sha TEXT NOT NULL, scope TEXT NOT NULL,
              segments TEXT NOT NULL, model TEXT NOT NULL, timing TEXT NOT NULL, created_at TEXT NOT NULL);
INSERT INTO "runs" VALUES('63824f235cca4c4eb148a1745ff84769','9fbe577b08cd484db70789ee41c21f5c','20eaebffe1816e0ffa6f7f854f5ef4ea80d5349faaf0ce1fec1b713e7fde58fa','665daf191c3ed361e8017050f004495c8231572e1e8d5bc1a0e2444429ff8875','{"end":2.0,"kind":"full","start":0.0}','[{"end":2.0,"index":0,"start":0.0,"text":"先试用一周。"}]','fixture','unknown','2026-11-29T04:44:15.133504+00:00');
CREATE INDEX recording_runs ON runs(recording_id,created_at);
COMMIT;
