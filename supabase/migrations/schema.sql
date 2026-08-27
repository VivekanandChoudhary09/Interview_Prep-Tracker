-- Create custom enum type for status
CREATE TYPE entry_status AS ENUM ('not_started', 'in_progress', 'completed');

-- Create trigger function to update updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create Modules Table
CREATE TABLE modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Trigger for modules
CREATE TRIGGER update_modules_updated_at
    BEFORE UPDATE ON modules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create Submodules Table
CREATE TABLE submodules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Trigger for submodules
CREATE TRIGGER update_submodules_updated_at
    BEFORE UPDATE ON submodules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create QnA Table
CREATE TABLE qna (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submodule_id UUID NOT NULL REFERENCES submodules(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT,
    my_explanation TEXT,
    excalidraw_data JSONB,
    status entry_status NOT NULL DEFAULT 'not_started',
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Trigger for qna
CREATE TRIGGER update_qna_updated_at
    BEFORE UPDATE ON qna
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create SQL Practice Table
CREATE TABLE sql_practice (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question TEXT NOT NULL,
    expected_answer TEXT,
    my_query TEXT,
    notes TEXT,
    status entry_status NOT NULL DEFAULT 'not_started',
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Trigger for sql_practice
CREATE TRIGGER update_sql_practice_updated_at
    BEFORE UPDATE ON sql_practice
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create System Designs Table
CREATE TABLE system_designs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    functional_requirements TEXT,
    non_functional_requirements TEXT,
    excalidraw_data JSONB,
    status entry_status NOT NULL DEFAULT 'not_started',
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Trigger for system_designs
CREATE TRIGGER update_system_designs_updated_at
    BEFORE UPDATE ON system_designs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create Progress Log Table
CREATE TABLE progress_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type TEXT NOT NULL, -- 'qna', 'sql', 'system_design'
    entity_id UUID NOT NULL,
    status entry_status NOT NULL,
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Row-Level Security (RLS) Enablement
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE submodules ENABLE ROW LEVEL SECURITY;
ALTER TABLE qna ENABLE ROW LEVEL SECURITY;
ALTER TABLE sql_practice ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Modules Policies
CREATE POLICY "Users can manage their own modules" 
    ON modules FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- Submodules Policies
CREATE POLICY "Users can manage their own submodules" 
    ON submodules FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- QnA Policies
CREATE POLICY "Users can manage their own qna" 
    ON qna FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- SQL Practice Policies
CREATE POLICY "Users can manage their own sql_practice" 
    ON sql_practice FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- System Designs Policies
CREATE POLICY "Users can manage their own system_designs" 
    ON system_designs FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- Progress Log Policies
CREATE POLICY "Users can manage their own progress_log" 
    ON progress_log FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- Automated Trigger to log progress updates for QnA, SQL, and System Design entries
CREATE OR REPLACE FUNCTION log_entity_progress()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO progress_log (entity_type, entity_id, status, user_id, updated_at)
    VALUES (TG_TABLE_NAME, NEW.id, NEW.status, NEW.user_id, timezone('utc'::text, now()));
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER qna_progress_trigger
    AFTER INSERT OR UPDATE OF status ON qna
    FOR EACH ROW
    EXECUTE FUNCTION log_entity_progress();

CREATE TRIGGER sql_progress_trigger
    AFTER INSERT OR UPDATE OF status ON sql_practice
    FOR EACH ROW
    EXECUTE FUNCTION log_entity_progress();

CREATE TRIGGER system_design_progress_trigger
    AFTER INSERT OR UPDATE OF status ON system_designs
    FOR EACH ROW
    EXECUTE FUNCTION log_entity_progress();
