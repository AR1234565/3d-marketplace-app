-- Fix: prevent_self_role_change() rejected every profile update.
--
-- The guard's first branch was:
--
--   IF OLD.id = NEW.id AND (NEW.role_granted_by IS NULL OR ...) THEN
--
-- `OLD.id = NEW.id` is always true when updating a row, so the branch always
-- ran and RAISE'd unless the update happened to be a BUYER <-> CREATOR swap.
-- The effect: updating display_name, avatar_url, bio, website or last_active on
-- your own profile raised "Self-promotion/demotion is not allowed", which broke
-- avatar upload and profile editing for every non-privileged user.
--
-- The guard now returns immediately unless the role is actually changing.
--
-- Idempotent (CREATE OR REPLACE).

create or replace function public.prevent_self_role_change()
returns trigger
language plpgsql
as $function$
begin
  -- Nothing to police unless the role itself is changing.
  if new.role is not distinct from old.role then
    return new;
  end if;

  -- Self-switching is only allowed between BUYER and CREATOR.
  if old.id = new.id and (new.role_granted_by is null or new.role_granted_by = old.id) then
    if (old.role = 'BUYER' and new.role = 'CREATOR')
       or (old.role = 'CREATOR' and new.role = 'BUYER') then
      return new;
    end if;
    raise exception 'Self-promotion/demotion is not allowed. Only BUYER <-> CREATOR switching is permitted.';
  end if;

  -- Role changes by someone else must record who granted them.
  if new.role_granted_by is null then
    raise exception 'role_granted_by must be set when changing roles';
  end if;

  return new;
end;
$function$;
