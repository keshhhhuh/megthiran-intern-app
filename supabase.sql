create table tasks (id bigint generated always as identity primary key, title text not null, description text, deadline date not null, status text default 'pending', created_at timestamptz default now());
create table announcements (id bigint generated always as identity primary key, title text not null, body text, created_at timestamptz default now());
create table submissions (id bigint generated always as identity primary key, task_id bigint, link text, notes text, created_at timestamptz default now());
-- Demo only: enable RLS + policies before real use.
