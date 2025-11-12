EventEase - Simple Event Management (HTML/CSS/JS + Supabase)

How to use:
1. Create a Supabase project at https://supabase.com
2. Create these tables (SQL examples below) in the Supabase Table Editor:
   - events (id serial primary key, title text, description text, venue text, date date, time text, image_url text, created_by uuid)
   - users (id uuid primary key, name text, email text) // optional profile table
   - bookings (id serial primary key, user_id uuid, event_id integer)
   - feedback (id serial primary key, user_id uuid, event_id integer, message text)

3. Create a Storage bucket named: event-images (public)
4. In all HTML files, open script.js and replace SUPABASE_URL and SUPABASE_ANON_KEY with your project's values.
   const SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co'
   const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY'

5. Test locally by opening index.html in the browser (you may need to serve files via a local server due to module imports).
   For example: python -m http.server 8000
   Then open http://localhost:8000

6. Deploy to Vercel:
   - Push repo to GitHub
   - Import project in Vercel (no build step required for static HTML)
   - Set environment variables in Vercel dashboard if you prefer to keep keys private (or hardcode for quick test)

SQL snippets (run in Supabase SQL editor):

CREATE TABLE events (
  id serial primary key,
  title text,
  description text,
  venue text,
  date date,
  time text,
  image_url text,
  created_by uuid
);

CREATE TABLE users (
  id uuid primary key,
  name text,
  email text
);

CREATE TABLE bookings (
  id serial primary key,
  user_id uuid,
  event_id integer
);

CREATE TABLE feedback (
  id serial primary key,
  user_id uuid,
  event_id integer,
  message text
);

Notes:
- This is a simple template to get you started. For production, add validation, authorization rules, RLS policies, image size/type checks, and better UX.
- For public/private buckets, configure Storage permissions in Supabase dashboard.
