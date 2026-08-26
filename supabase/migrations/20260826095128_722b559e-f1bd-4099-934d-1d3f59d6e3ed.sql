-- Enums
CREATE TYPE public.app_role AS ENUM ('dispatcher', 'ambulance', 'hospital');
CREATE TYPE public.node_type AS ENUM ('village', 'hospital', 'junction');
CREATE TYPE public.ambulance_status AS ENUM ('idle', 'enroute_patient', 'enroute_hospital');
CREATE TYPE public.patient_status AS ENUM ('waiting', 'assigned', 'enroute', 'delivered', 'unrouted');
CREATE TYPE public.feed_kind AS ENUM ('criticalAlert', 'routingFailure', 'hospitalAck', 'dispatchUpdate');

-- Shared updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Profiles
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  role public.app_role NOT NULL DEFAULT 'dispatcher',
  ambulance_id TEXT,
  hospital_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own profile" ON public.profiles FOR ALL TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Network nodes
CREATE TABLE public.network_nodes (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  type public.node_type NOT NULL,
  x DOUBLE PRECISION NOT NULL,
  y DOUBLE PRECISION NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.network_nodes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.network_nodes TO authenticated;
GRANT ALL ON public.network_nodes TO service_role;
ALTER TABLE public.network_nodes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Network nodes are public" ON public.network_nodes FOR SELECT USING (true);
CREATE POLICY "Signed-in users edit network nodes" ON public.network_nodes FOR ALL TO authenticated
  USING (true) WITH CHECK (true);
CREATE TRIGGER network_nodes_updated_at BEFORE UPDATE ON public.network_nodes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Road edges
CREATE TABLE public.road_edges (
  edge_id TEXT NOT NULL PRIMARY KEY,
  from_node TEXT NOT NULL REFERENCES public.network_nodes(id) ON DELETE CASCADE,
  to_node TEXT NOT NULL REFERENCES public.network_nodes(id) ON DELETE CASCADE,
  minutes INTEGER NOT NULL DEFAULT 0,
  closed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.road_edges TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.road_edges TO authenticated;
GRANT ALL ON public.road_edges TO service_role;
ALTER TABLE public.road_edges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Roads are public" ON public.road_edges FOR SELECT USING (true);
CREATE POLICY "Signed-in users edit roads" ON public.road_edges FOR ALL TO authenticated
  USING (true) WITH CHECK (true);
CREATE TRIGGER road_edges_updated_at BEFORE UPDATE ON public.road_edges
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Hospitals
CREATE TABLE public.hospitals (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  node_id TEXT NOT NULL REFERENCES public.network_nodes(id) ON DELETE CASCADE,
  beds INTEGER NOT NULL DEFAULT 0,
  specialists TEXT[] NOT NULL DEFAULT '{}',
  medicine_stock JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hospitals TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hospitals TO authenticated;
GRANT ALL ON public.hospitals TO service_role;
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hospitals are public" ON public.hospitals FOR SELECT USING (true);
CREATE POLICY "Signed-in users edit hospitals" ON public.hospitals FOR ALL TO authenticated
  USING (true) WITH CHECK (true);
CREATE TRIGGER hospitals_updated_at BEFORE UPDATE ON public.hospitals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Patients / emergencies
CREATE TABLE public.patients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  node_id TEXT NOT NULL REFERENCES public.network_nodes(id) ON DELETE CASCADE,
  tier SMALLINT NOT NULL DEFAULT 3,
  symptoms TEXT[] NOT NULL DEFAULT '{}',
  required_specialist TEXT NOT NULL DEFAULT 'General',
  required_medicine TEXT NOT NULL DEFAULT 'Oxygen',
  status public.patient_status NOT NULL DEFAULT 'waiting',
  ambulance_id TEXT,
  hospital_id TEXT REFERENCES public.hospitals(id) ON DELETE SET NULL,
  eta_seconds INTEGER NOT NULL DEFAULT 0,
  acked_by TEXT,
  reported_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.patients TO authenticated;
GRANT ALL ON public.patients TO service_role;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read emergencies" ON public.patients FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in users create emergencies" ON public.patients FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Signed-in users update emergencies" ON public.patients FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users delete emergencies" ON public.patients FOR DELETE TO authenticated USING (true);
CREATE TRIGGER patients_updated_at BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Ambulances
CREATE TABLE public.ambulances (
  id TEXT NOT NULL PRIMARY KEY,
  label TEXT NOT NULL,
  node_id TEXT NOT NULL REFERENCES public.network_nodes(id) ON DELETE CASCADE,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  status public.ambulance_status NOT NULL DEFAULT 'idle',
  patient_id UUID REFERENCES public.patients(id) ON DELETE SET NULL,
  hospital_id TEXT REFERENCES public.hospitals(id) ON DELETE SET NULL,
  path TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ambulances TO authenticated;
GRANT ALL ON public.ambulances TO service_role;
ALTER TABLE public.ambulances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read ambulances" ON public.ambulances FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in users edit ambulances" ON public.ambulances FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER ambulances_updated_at BEFORE UPDATE ON public.ambulances
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Activity feed
CREATE TABLE public.feed_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  kind public.feed_kind NOT NULL,
  message TEXT NOT NULL,
  tier SMALLINT,
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.feed_events TO authenticated;
GRANT ALL ON public.feed_events TO service_role;
ALTER TABLE public.feed_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read feed" ON public.feed_events FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in users write feed" ON public.feed_events FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Signed-in users clear feed" ON public.feed_events FOR DELETE TO authenticated USING (true);

-- Hospital alerts
CREATE TABLE public.hospital_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id TEXT NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  tier SMALLINT NOT NULL DEFAULT 3,
  required_specialist TEXT NOT NULL DEFAULT 'General',
  required_medicine TEXT NOT NULL DEFAULT 'Oxygen',
  eta_seconds INTEGER NOT NULL DEFAULT 0,
  acked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hospital_alerts TO authenticated;
GRANT ALL ON public.hospital_alerts TO service_role;
ALTER TABLE public.hospital_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read alerts" ON public.hospital_alerts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in users edit alerts" ON public.hospital_alerts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER hospital_alerts_updated_at BEFORE UPDATE ON public.hospital_alerts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_patients_status ON public.patients(status);
CREATE INDEX idx_hospital_alerts_hospital ON public.hospital_alerts(hospital_id);
CREATE INDEX idx_feed_events_created_at ON public.feed_events(created_at DESC);

-- Seed: network nodes
INSERT INTO public.network_nodes (id, name, type, x, y, lat, lng) VALUES
  ('V1','Bansera','village',90,120,23.9-120/900.0,85.1+90/900.0),
  ('V2','Kotli','village',100,330,23.9-330/900.0,85.1+100/900.0),
  ('V3','Sundarpur','village',250,470,23.9-470/900.0,85.1+250/900.0),
  ('V4','Deogaon','village',520,500,23.9-500/900.0,85.1+520/900.0),
  ('V5','Rampara','village',700,130,23.9-130/900.0,85.1+700/900.0),
  ('V6','Chandwa','village',470,70,23.9-70/900.0,85.1+470/900.0),
  ('J1','Mirpur Junction','junction',230,230,23.9-230/900.0,85.1+230/900.0),
  ('J2','Salt Pan Crossing','junction',390,350,23.9-350/900.0,85.1+390/900.0),
  ('J3','Ridge Turn','junction',590,240,23.9-240/900.0,85.1+590/900.0),
  ('J4','River Bridge','junction',330,130,23.9-130/900.0,85.1+330/900.0),
  ('H1','Mirpur District Hospital','hospital',200,60,23.9-60/900.0,85.1+200/900.0),
  ('H2','Sundarpur CHC','hospital',430,470,23.9-470/900.0,85.1+430/900.0),
  ('H3','Rampara Medical College','hospital',760,330,23.9-330/900.0,85.1+760/900.0);

-- Seed: roads (minutes = straight-line map distance / 12, rounded)
INSERT INTO public.road_edges (edge_id, from_node, to_node, minutes, closed)
SELECT 'E-' || a.id || '-' || b.id, a.id, b.id,
       round(sqrt(power(a.x - b.x, 2) + power(a.y - b.y, 2)) / 12.0)::int, false
FROM (VALUES
  ('V1','J4'),('V1','H1'),('V1','J1'),('J1','H1'),('J1','J4'),
  ('J1','V2'),('V2','V3'),('V3','J2'),('J2','J1'),('J2','H2'),
  ('H2','V4'),('V4','J2'),('V4','H3'),('J2','J3'),('J3','H3'),
  ('J3','V5'),('V5','H3'),('J4','V6'),('V6','J3'),('J4','J3')
) AS e(f, t)
JOIN public.network_nodes a ON a.id = e.f
JOIN public.network_nodes b ON b.id = e.t;

-- Seed: hospitals
INSERT INTO public.hospitals (id, name, node_id, beds, specialists, medicine_stock) VALUES
  ('H1','Mirpur District Hospital','H1',6,ARRAY['General','Cardiology','Trauma'],'{"Antivenom":3,"Adrenaline":4,"Insulin":2,"Oxygen":8,"Plasma":2}'::jsonb),
  ('H2','Sundarpur CHC','H2',3,ARRAY['General','Obstetrics','Pediatrics'],'{"Antivenom":2,"Adrenaline":1,"Insulin":3,"Oxygen":5,"Plasma":0}'::jsonb),
  ('H3','Rampara Medical College','H3',9,ARRAY['General','Cardiology','Trauma','Obstetrics','Pediatrics'],'{"Antivenom":4,"Adrenaline":5,"Insulin":4,"Oxygen":10,"Plasma":6}'::jsonb);

-- Seed: ambulances
INSERT INTO public.ambulances (id, label, node_id, lat, lng, status)
SELECT v.id, v.label, v.node_id, n.lat, n.lng, 'idle'::public.ambulance_status
FROM (VALUES
  ('A1','MR-01 Mirpur','H1'),
  ('A2','MR-02 Junction','J1'),
  ('A3','MR-03 Sundarpur','H2'),
  ('A4','MR-04 Rampara','H3')
) AS v(id, label, node_id)
JOIN public.network_nodes n ON n.id = v.node_id;