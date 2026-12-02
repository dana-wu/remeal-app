-- Optional demo data: three approved clubs and three listings that close a few hours from now.
-- Run in Supabase → SQL Editor after schema.sql. Run again any time you want fresh demo listings.

/*insert into public.organizations (id, name_en, name_zh, faculty_name, faculty_email, status, valid_until) values
  ('00000000-0000-0000-0000-0000000000d1', 'NCCU Debate Club', '政大辯論社', 'Prof. Chen', 'chen@nccu.edu.tw', 'approved', '2027-01-31'),
  ('00000000-0000-0000-0000-0000000000f1', 'NCCU Finance Society', '政大金融研究社', 'Prof. Lin', 'lin@nccu.edu.tw', 'approved', '2027-01-31'),
  ('00000000-0000-0000-0000-0000000000c1', 'NCCU Coding Club', '政大程式設計社', 'Prof. Wang', 'wang@nccu.edu.tw', 'approved', '2027-01-31')
on conflict (id) do nothing;

insert into public.listings (org_id, event_en, event_zh, meal_en, meal_zh, allergens_en, allergens_zh, storage_en, storage_zh, building, total, book_by, img, veg) values
  ('00000000-0000-0000-0000-0000000000d1', 'Autumn Debate Finals Reception', '秋季辯論決賽餐會', 'Vegetarian bento', '素食便當', 'Soy · Gluten', '大豆 · 麩質', 'Keep at room temperature', '常溫保存', 'general', 20, now() + interval '3 hours', 'bento', true),
  ('00000000-0000-0000-0000-0000000000f1', 'Finance Forum Lunch', '金融論壇午餐', 'Chicken sandwich', '雞肉三明治', 'Egg · Milk · Gluten', '蛋 · 牛奶 · 麩質', 'Keep chilled', '冷藏保存', 'commerce', 3, now() + interval '2 hours', 'sandwich', false),
  ('00000000-0000-0000-0000-0000000000c1', 'Hackathon Wrap-up', '黑客松成果分享會', 'Garden salad', '田園沙拉', 'Nuts', '堅果', 'Keep chilled', '冷藏保存', 'info', 5, now() + interval '4 hours', 'salad', true);
*/
-- Make yourself admin and a member of the demo Debate Club (log in to the app once first):
-- update public.profiles set is_admin = true where email = 'YOUR_ID@nccu.edu.tw';
-- insert into public.org_members select '00000000-0000-0000-0000-0000000000d1', id from public.profiles where email = 'YOUR_ID@nccu.edu.tw';
