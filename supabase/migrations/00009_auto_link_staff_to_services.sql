-- Auto-link owner staff rows to all their business's active services.
-- This ensures the public booking page shows staff for each service.

insert into public.service_staff (service_id, staff_id)
select s.id as service_id, st.id as staff_id
from public.services s
join public.staff st on st.business_id = s.business_id
where st.role = 'owner'
  and st.invite_status = 'accepted'
  and not exists (
    select 1 from public.service_staff ss
    where ss.service_id = s.id and ss.staff_id = st.id
  );
