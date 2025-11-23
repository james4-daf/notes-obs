-- Create folders table
create table folders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for folders
alter table folders enable row level security;

-- Create policies for folders
create policy "Users can create their own folders"
  on folders for insert
  with check (auth.uid() = user_id);

create policy "Users can view their own folders"
  on folders for select
  using (auth.uid() = user_id);

create policy "Users can update their own folders"
  on folders for update
  using (auth.uid() = user_id);

create policy "Users can delete their own folders"
  on folders for delete
  using (auth.uid() = user_id);

-- Create notes table
create table notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  folder_id uuid references folders(id) on delete set null,
  title text,
  content text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table notes enable row level security;

-- Create policies
create policy "Users can create their own notes"
  on notes for insert
  with check (auth.uid() = user_id);

create policy "Users can view their own notes"
  on notes for select
  using (auth.uid() = user_id);

create policy "Users can update their own notes"
  on notes for update
  using (auth.uid() = user_id);

create policy "Users can delete their own notes"
  on notes for delete
  using (auth.uid() = user_id);

-- Create links table for bi-directional linking
create table links (
  id uuid default gen_random_uuid() primary key,
  source_note_id uuid references notes(id) on delete cascade not null,
  target_note_id uuid references notes(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(source_note_id, target_note_id)
);

-- Enable RLS for links
alter table links enable row level security;

-- Create policies for links (users can only see links between notes they own)
create policy "Users can manage links for their notes"
  on links for all
  using (
    exists (
      select 1 from notes
      where id = links.source_note_id
      and user_id = auth.uid()
    )
  );
