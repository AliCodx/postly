import { createClient } from '@supabase/supabase-js';
import env from '../config/env';
import { firebaseAuth } from './firebase';

const supabaseUrl = env.supabaseUrl || 'https://placeholder.supabase.co';
const supabaseKey = env.supabaseKey || 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseKey, {
  accessToken: async () => firebaseAuth?.currentUser?.getIdToken() ?? null,
});
