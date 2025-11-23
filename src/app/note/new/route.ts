import { createClient } from '@/lib/supabase-server';
import { redirect } from 'next/navigation';

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: user.id,
      title: null,
      content: '',
    })
    .select()
    .single();

  if (error) {
    redirect('/');
  }

  redirect(`/note/${data.id}`);
}
