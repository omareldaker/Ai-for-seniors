-- Sandak database (SQLite). Four small tables.
CREATE TABLE devices (id INTEGER PRIMARY KEY, name TEXT, used_for TEXT, how_to_use TEXT);
CREATE TABLE insurance (id INTEGER PRIMARY KEY, name TEXT, who_for TEXT, covers TEXT);
CREATE TABLE symptom_log (id INTEGER PRIMARY KEY AUTOINCREMENT, symptom TEXT, suggestion TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE faqs (id INTEGER PRIMARY KEY, question TEXT, answer TEXT);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);

-- Place for the Gemini API: paste the key in the app (Settings) or here.
INSERT INTO settings VALUES ('gemini_api_key', '');
INSERT INTO settings VALUES ('gemini_model', 'gemini-2.5-flash');

INSERT INTO devices (name, used_for, how_to_use) VALUES
('Back brace', 'Gives support to the lower back during standing or walking.', 'Wrap it around your waist over a thin shirt.|Pull the straps until it feels firm but you can still breathe easily.|Wear it for short periods and take it off when resting.'),
('Knee support', 'Keeps the knee warm and steady when it hurts on stairs or walking.', 'Sit down and slide the support over your foot and up to the knee.|Centre the opening over your kneecap.|It should feel snug, not tight. Remove it if your leg turns numb.'),
('Walker', 'Helps with balance and takes weight off weak legs.', 'Set the handles at wrist height when you stand straight.|Move the walker forward first, then step into it.|Keep all four legs on the floor and never lean on a walker that wobbles.'),
('Blood pressure monitor', 'Measures blood pressure at home.', 'Sit quietly for five minutes with your back supported.|Place the cuff on your bare upper arm at heart level.|Press start, keep still and do not talk. Write the numbers down.');

INSERT INTO insurance (name, who_for, covers) VALUES
('Government health insurance (Health Insurance Organization)', 'Employees, pensioners and students who are registered.', 'Doctor visits, hospital care and some medicines at contracted facilities.'),
('Universal Health Insurance System', 'Citizens in the governorates where the new system has started.', 'A national plan being introduced step by step, covering family doctor and hospital care.'),
('Private health insurance', 'Anyone who can buy a plan from a private company.', 'Coverage and price depend on the plan. Ask about age limits and existing conditions.');

INSERT INTO faqs (question, answer) VALUES
('Why do seniors need health insurance?', 'As we grow older we visit doctors, take tests and sometimes stay in hospital more often. Insurance helps pay for this, so one illness does not use up a family''s savings.'),
('What happens without insurance in Egypt?', 'Many people pay for care from their own pocket. A hospital stay or a long treatment can be very expensive, and some people delay seeing a doctor because of the cost.'),
('Is there a national plan?', 'Yes. Egypt is introducing the Universal Health Insurance System step by step, governorate by governorate. Ask your local health office if your governorate is included.'),
('How do I choose a plan?', 'Check which doctors and hospitals accept it, what it costs each year, and any age limits or rules about existing conditions. Ask a family member to read the papers with you.'),
('What should I bring when I ask about insurance?', 'Bring your national ID, your latest medical papers and a list of the medicines you take.');
