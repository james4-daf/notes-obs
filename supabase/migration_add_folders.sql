-- Migration: Add folders table and folder_id to notes
-- Run this in your Supabase SQL editor

-- Step 1: Create folders table first
create table if not exists folders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Step 2: Enable RLS for folders
alter table folders enable row level security;

-- Step 3: Create policies for folders
drop policy if exists "Users can create their own folders" on folders;
create policy "Users can create their own folders"
  on folders for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can view their own folders" on folders;
create policy "Users can view their own folders"
  on folders for select
  using (auth.uid() = user_id);

drop policy if exists "Users can update their own folders" on folders;
create policy "Users can update their own folders"
  on folders for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own folders" on folders;
create policy "Users can delete their own folders"
  on folders for delete
  using (auth.uid() = user_id);

-- Step 4: Add folder_id column to notes table (now that folders table exists)
do $$
begin
  if not exists (
    select 1 from information_schema.columns 
    where table_name = 'notes' and column_name = 'folder_id'
  ) then
    alter table notes add column folder_id uuid references folders(id) on delete set null;
  end if;
end $$;
