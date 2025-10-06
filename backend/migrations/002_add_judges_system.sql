-- CreateTable
CREATE TABLE "judges" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "certification" TEXT NOT NULL,
    "experience" INTEGER NOT NULL DEFAULT 0,
    "contact_info" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "judges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "judge_configurations" (
    "id" SERIAL NOT NULL,
    "judge1_id" INTEGER NOT NULL,
    "judge1_position" TEXT NOT NULL,
    "judge1_control_min" INTEGER NOT NULL,
    "judge1_control_max" INTEGER NOT NULL,
    "judge2_id" INTEGER NOT NULL,
    "judge2_position" TEXT NOT NULL,
    "judge2_control_min" INTEGER NOT NULL,
    "judge2_control_max" INTEGER NOT NULL,
    "judge3_id" INTEGER NOT NULL,
    "judge3_position" TEXT NOT NULL,
    "judge3_control_min" INTEGER NOT NULL,
    "judge3_control_max" INTEGER NOT NULL,
    "scoring_mode" TEXT NOT NULL,
    "competition_level" TEXT NOT NULL,
    "configured_by" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "configured_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "judge_configurations_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "judge_configurations" ADD CONSTRAINT "judge_configurations_judge1_id_fkey" FOREIGN KEY ("judge1_id") REFERENCES "judges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "judge_configurations" ADD CONSTRAINT "judge_configurations_judge2_id_fkey" FOREIGN KEY ("judge2_id") REFERENCES "judges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "judge_configurations" ADD CONSTRAINT "judge_configurations_judge3_id_fkey" FOREIGN KEY ("judge3_id") REFERENCES "judges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Insert some sample judges
INSERT INTO "judges" (name, level, certification, experience, contact_info) VALUES
('Juan Carlos Pérez', 'Nacional', 'A1', 5, '{"email": "juan.perez@email.com", "phone": "+1234567890"}'),
('María González López', 'Internacional', 'A2', 8, '{"email": "maria.gonzalez@email.com", "phone": "+1234567891"}'),
('Carlos Alberto Martín', 'Regional', 'B1', 3, '{"email": "carlos.martin@email.com", "phone": "+1234567892"}'),
('Ana Isabel Rodríguez', 'Nacional', 'A1', 6, '{"email": "ana.rodriguez@email.com", "phone": "+1234567893"}'),
('Luis Fernando Torres', 'Internacional', 'A2', 12, '{"email": "luis.torres@email.com", "phone": "+1234567894"}'),
('Carmen Rosa Silva', 'Regional', 'B1', 4, '{"email": "carmen.silva@email.com", "phone": "+1234567895"}');