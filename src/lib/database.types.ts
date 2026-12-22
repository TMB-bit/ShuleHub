export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      academic_years: {
        Row: {
          branch_id: string
          ends_on: string | null
          id: string
          is_current: boolean
          name: string
          school_id: string
          starts_on: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          ends_on?: string | null
          id?: string
          is_current?: boolean
          name: string
          school_id: string
          starts_on?: string | null
        }
        Update: {
          branch_id?: string
          ends_on?: string | null
          id?: string
          is_current?: boolean
          name?: string
          school_id?: string
          starts_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "academic_years_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "academic_years_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          attendance_date: string
          branch_id: string
          class_id: string
          created_at: string
          id: string
          marked_by: string | null
          remarks: string | null
          school_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
        }
        ComputedFields: never
        Insert: {
          attendance_date?: string
          branch_id: string
          class_id: string
          created_at?: string
          id?: string
          marked_by?: string | null
          remarks?: string | null
          school_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
        }
        Update: {
          attendance_date?: string
          branch_id?: string
          class_id?: string
          created_at?: string
          id?: string
          marked_by?: string | null
          remarks?: string | null
          school_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "attendance_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_class_school_fk"
            columns: ["class_id", "school_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "attendance_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_school_fk"
            columns: ["student_id", "school_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      branch_levels: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          level: Database["public"]["Enums"]["education_level"]
          school_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          level: Database["public"]["Enums"]["education_level"]
          school_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          level?: Database["public"]["Enums"]["education_level"]
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_levels_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "branch_levels_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          created_at: string
          id: string
          is_headquarters: boolean
          name: string
          school_id: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_headquarters?: boolean
          name: string
          school_id: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          is_headquarters?: boolean
          name?: string
          school_id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          academic_year_id: string | null
          branch_id: string
          created_at: string
          id: string
          level: Database["public"]["Enums"]["education_level"]
          name: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id?: string | null
          branch_id: string
          created_at?: string
          id?: string
          level: Database["public"]["Enums"]["education_level"]
          name: string
          school_id: string
        }
        Update: {
          academic_year_id?: string | null
          branch_id?: string
          created_at?: string
          id?: string
          level?: Database["public"]["Enums"]["education_level"]
          name?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "classes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_results: {
        Row: {
          branch_id: string
          created_at: string
          entered_by: string | null
          exam_id: string
          grade: string | null
          id: string
          marks: number
          remarks: string | null
          school_id: string
          student_id: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          entered_by?: string | null
          exam_id: string
          grade?: string | null
          id?: string
          marks: number
          remarks?: string | null
          school_id: string
          student_id: string
          subject_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          entered_by?: string | null
          exam_id?: string
          grade?: string | null
          id?: string
          marks?: number
          remarks?: string | null
          school_id?: string
          student_id?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_results_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "exam_results_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_results_exam_school_fk"
            columns: ["exam_id", "school_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "exam_results_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_results_student_school_fk"
            columns: ["student_id", "school_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "exam_results_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_results_subject_school_fk"
            columns: ["subject_id", "school_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      exams: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          level: Database["public"]["Enums"]["education_level"]
          name: string
          school_id: string
          starts_on: string | null
          term_name: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          level: Database["public"]["Enums"]["education_level"]
          name: string
          school_id: string
          starts_on?: string | null
          term_name?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          level?: Database["public"]["Enums"]["education_level"]
          name?: string
          school_id?: string
          starts_on?: string | null
          term_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exams_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "exams_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          branch_id: string | null
          created_at: string
          created_by: string | null
          id: string
          role: Database["public"]["Enums"]["membership_role"]
          school_id: string
          status: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["membership_role"]
          school_id: string
          status?: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["membership_role"]
          school_id?: string
          status?: Database["public"]["Enums"]["membership_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "memberships_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      school_invitations: {
        Row: {
          accepted_at: string | null
          branch_id: string
          created_at: string
          created_by: string
          email: string
          expires_at: string
          id: string
          role: Database["public"]["Enums"]["membership_role"]
          school_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          branch_id: string
          created_at?: string
          created_by: string
          email: string
          expires_at?: string
          id?: string
          role: Database["public"]["Enums"]["membership_role"]
          school_id: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          branch_id?: string
          created_at?: string
          created_by?: string
          email?: string
          expires_at?: string
          id?: string
          role?: Database["public"]["Enums"]["membership_role"]
          school_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_invitations_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "school_invitations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          created_at: string
          id: string
          logo_path: string | null
          motto: string | null
          vision: string | null
          mission: string | null
          about: string | null
          contact_email: string | null
          contact_phone: string | null
          whatsapp_phone: string | null
          physical_address: string | null
          postal_address: string | null
          region: string | null
          district: string | null
          registration_number: string | null
          website_url: string | null
          facebook_url: string | null
          instagram_url: string | null
          youtube_url: string | null
          headteacher_name: string | null
          founded_year: number | null
          name: string
          owner_user_id: string
          registration_type: Database["public"]["Enums"]["school_registration_type"]
          slug: string
          status: string
          trial_ends_at: string
          trial_started_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          logo_path?: string | null
          motto?: string | null
          vision?: string | null
          mission?: string | null
          about?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          whatsapp_phone?: string | null
          physical_address?: string | null
          postal_address?: string | null
          region?: string | null
          district?: string | null
          registration_number?: string | null
          website_url?: string | null
          facebook_url?: string | null
          instagram_url?: string | null
          youtube_url?: string | null
          headteacher_name?: string | null
          founded_year?: number | null
          name: string
          owner_user_id: string
          registration_type?: Database["public"]["Enums"]["school_registration_type"]
          slug: string
          status?: string
          trial_ends_at?: string
          trial_started_at?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_path?: string | null
          motto?: string | null
          vision?: string | null
          mission?: string | null
          about?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          whatsapp_phone?: string | null
          physical_address?: string | null
          postal_address?: string | null
          region?: string | null
          district?: string | null
          registration_number?: string | null
          website_url?: string | null
          facebook_url?: string | null
          instagram_url?: string | null
          youtube_url?: string | null
          headteacher_name?: string | null
          founded_year?: number | null
          name?: string
          owner_user_id?: string
          registration_type?: Database["public"]["Enums"]["school_registration_type"]
          slug?: string
          status?: string
          trial_ends_at?: string
          trial_started_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      student_enrollments: {
        Row: {
          academic_year_id: string | null
          branch_id: string
          class_id: string
          enrolled_at: string
          id: string
          school_id: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id?: string | null
          branch_id: string
          class_id: string
          enrolled_at?: string
          id?: string
          school_id: string
          status?: string
          student_id: string
        }
        Update: {
          academic_year_id?: string | null
          branch_id?: string
          class_id?: string
          enrolled_at?: string
          id?: string
          school_id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_class_school_fk"
            columns: ["class_id", "school_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "enrollment_student_school_fk"
            columns: ["student_id", "school_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "student_enrollments_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_enrollments_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "student_enrollments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_enrollments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          branch_id: string
          created_at: string
          date_of_birth: string | null
          first_name: string
          gender: Database["public"]["Enums"]["person_gender"]
          guardian_name: string | null
          guardian_phone: string | null
          id: string
          last_name: string
          middle_name: string | null
          school_id: string
          status: string
          student_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          date_of_birth?: string | null
          first_name: string
          gender?: Database["public"]["Enums"]["person_gender"]
          guardian_name?: string | null
          guardian_phone?: string | null
          id?: string
          last_name: string
          middle_name?: string | null
          school_id: string
          status?: string
          student_number: string
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          date_of_birth?: string | null
          first_name?: string
          gender?: Database["public"]["Enums"]["person_gender"]
          guardian_name?: string | null
          guardian_phone?: string | null
          id?: string
          last_name?: string
          middle_name?: string | null
          school_id?: string
          status?: string
          student_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      curriculum_subjects: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          learning_area: string
          level: Database["public"]["Enums"]["education_level"]
          name: string
          requirement: string
          curriculum_year: number
          sort_order: number
          source_url: string
          stream: string
          subject_kind: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          learning_area: string
          level: Database["public"]["Enums"]["education_level"]
          name: string
          requirement: string
          curriculum_year?: number
          sort_order?: number
          source_url: string
          stream?: string
          subject_kind?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          learning_area?: string
          level?: Database["public"]["Enums"]["education_level"]
          name?: string
          requirement?: string
          curriculum_year?: number
          sort_order?: number
          source_url?: string
          stream?: string
          subject_kind?: string
        }
        Relationships: []
      }
      subjects: {
        Row: {
          branch_id: string
          catalog_subject_id: string | null
          code: string | null
          created_at: string
          id: string
          is_compulsory: boolean
          is_offered: boolean
          learning_area: string | null
          level: Database["public"]["Enums"]["education_level"]
          name: string
          school_id: string
          stream: string
          subject_kind: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          catalog_subject_id?: string | null
          code?: string | null
          created_at?: string
          id?: string
          is_compulsory?: boolean
          is_offered?: boolean
          learning_area?: string | null
          level: Database["public"]["Enums"]["education_level"]
          name: string
          school_id: string
          stream?: string
          subject_kind?: string
        }
        Update: {
          branch_id?: string
          catalog_subject_id?: string | null
          code?: string | null
          created_at?: string
          id?: string
          is_compulsory?: boolean
          is_offered?: boolean
          learning_area?: string | null
          level?: Database["public"]["Enums"]["education_level"]
          name?: string
          school_id?: string
          stream?: string
          subject_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "subjects_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subjects_catalog_subject_id_fkey"
            columns: ["catalog_subject_id"]
            isOneToOne: false
            referencedRelation: "curriculum_subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_subjects: {
        Row: {
          branch_id: string
          class_id: string
          created_at: string
          id: string
          school_id: string
          subject_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          class_id: string
          created_at?: string
          id?: string
          school_id: string
          subject_id: string
          teacher_id: string
        }
        Update: {
          branch_id?: string
          class_id?: string
          created_at?: string
          id?: string
          school_id?: string
          subject_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_subject_class_school_fk"
            columns: ["class_id", "school_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "teacher_subject_subject_school_fk"
            columns: ["subject_id", "school_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "teacher_subject_teacher_school_fk"
            columns: ["teacher_id", "school_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "teacher_subjects_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "teacher_subjects_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_subjects_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_subjects_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_subjects_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teachers: {
        Row: {
          branch_id: string
          created_at: string
          email: string | null
          employee_number: string | null
          first_name: string
          id: string
          last_name: string
          phone: string | null
          school_id: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          email?: string | null
          employee_number?: string | null
          first_name: string
          id?: string
          last_name: string
          phone?: string | null
          school_id: string
          status?: string
          user_id?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string
          email?: string | null
          employee_number?: string | null
          first_name?: string
          id?: string
          last_name?: string
          phone?: string | null
          school_id?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teachers_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "teachers_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      timetable_entries: {
        Row: {
          branch_id: string
          class_id: string
          created_at: string
          day_of_week: number
          ends_at: string
          id: string
          room: string | null
          school_id: string
          starts_at: string
          subject_id: string
          teacher_id: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          class_id: string
          created_at?: string
          day_of_week: number
          ends_at: string
          id?: string
          room?: string | null
          school_id: string
          starts_at: string
          subject_id: string
          teacher_id?: string | null
        }
        Update: {
          branch_id?: string
          class_id?: string
          created_at?: string
          day_of_week?: number
          ends_at?: string
          id?: string
          room?: string | null
          school_id?: string
          starts_at?: string
          subject_id?: string
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "timetable_class_school_fk"
            columns: ["class_id", "school_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "timetable_entries_branch_id_school_id_fkey"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "timetable_entries_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timetable_entries_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timetable_entries_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timetable_entries_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timetable_subject_school_fk"
            columns: ["subject_id", "school_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "timetable_teacher_school_fk"
            columns: ["teacher_id", "school_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_school_invitation: { Args: { p_token: string }; Returns: string }
      create_school_invitation: {
        Args: {
          p_branch_id: string
          p_email: string
          p_role: Database["public"]["Enums"]["membership_role"]
          p_school_id: string
        }
        Returns: string
      }
      create_school_with_owner: {
        Args: {
          p_logo_path?: string
          p_name: string
          p_registration_type?: Database["public"]["Enums"]["school_registration_type"]
          p_slug: string
        }
        Returns: string
      }
    }
    Enums: {
      attendance_status: "present" | "absent" | "late" | "excused"
      education_level: "primary" | "secondary" | "advanced"
      membership_role: "school_owner" | "secretary" | "teacher"
      membership_status: "active" | "invited" | "suspended"
      person_gender: "male" | "female" | "other" | "unspecified"
      school_registration_type: "single" | "group"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      attendance_status: ["present", "absent", "late", "excused"],
      education_level: ["primary", "secondary", "advanced"],
      membership_role: ["school_owner", "secretary", "teacher"],
      membership_status: ["active", "invited", "suspended"],
      person_gender: ["male", "female", "other", "unspecified"],
      school_registration_type: ["single", "group"],
    },
  },
} as const
