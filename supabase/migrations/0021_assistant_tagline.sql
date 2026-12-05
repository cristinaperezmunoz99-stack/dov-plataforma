-- Área de cada asistente para la tarjeta ("Formulación de casos", "Supervisión de casos"...).
alter table public.assistants add column tagline text not null default '' check (char_length(tagline) <= 60);
