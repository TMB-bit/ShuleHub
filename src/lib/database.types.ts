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
  private: {
    Tables: {
      student_number_sequences: {
        Row: {
          branch_id: string
          next_value: number
          school_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          next_value?: number
          school_id: string
        }
        Update: {
          branch_id?: string
          next_value?: number
          school_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_school_invitation: { Args: { p_token: string }; Returns: string }
      can_access_branch: { Args: { p_branch_id: string }; Returns: boolean }
      create_campus_with_owner: {
        Args: {
          p_contact_email?: string
          p_contact_phone?: string
          p_country?: string
          p_district?: string
          p_levels: Database["public"]["Enums"]["education_level"][]
          p_logo_path?: string
          p_name: string
          p_physical_address?: string
          p_region?: string
          p_slug: string
        }
        Returns: string
      }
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
      has_school_role: {
        Args: {
          p_roles: Database["public"]["Enums"]["membership_role"][]
          p_school_id: string
        }
        Returns: boolean
      }
      list_public_school_announcements: {
        Args: { p_hostname: string; p_school_id: string }
        Returns: {
          attachment_url: string
          content: string
          content_en: string
          created_at: string
          id: string
          school_id: string
          title: string
          title_en: string
        }[]
      }
      list_public_school_events: {
        Args: { p_hostname: string; p_school_id: string }
        Returns: {
          description: string
          description_en: string
          event_date: string
          id: string
          image_url: string
          school_id: string
          title: string
          title_en: string
        }[]
      }
      list_public_school_library: {
        Args: { p_hostname: string; p_school_id: string }
        Returns: {
          created_at: string
          file_type: string
          file_url: string
          form: string
          id: string
          school_id: string
          subject: string
          subject_en: string
          title: string
          title_en: string
        }[]
      }
      list_public_school_teachers: {
        Args: { p_hostname: string }
        Returns: {
          full_name: string
          school_id: string
          subjects: string[]
          teacher_id: string
        }[]
      }
      lookup_public_school_result: {
        Args: { p_hostname: string; p_student_number: string }
        Returns: {
          exam_date: string
          exam_title: string
          exam_type: string
          grade: string
          marks: number
          max_marks: number
          school_id: string
          school_name: string
          student_name: string
          subject_name: string
        }[]
      }
      resolve_public_school_site: {
        Args: { p_hostname: string }
        Returns: {
          about: string
          contact_email: string
          contact_phone: string
          district: string
          education_level: Database["public"]["Enums"]["education_level"]
          facebook_url: string
          founded_year: number
          headteacher_name: string
          instagram_url: string
          logo_path: string
          mission: string
          motto: string
          physical_address: string
          postal_address: string
          region: string
          registration_number: string
          school_id: string
          school_name: string
          school_slug: string
          vision: string
          website_url: string
          whatsapp_phone: string
          youtube_url: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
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
      announcements: {
        Row: {
          attachment_url: string | null
          branch_id: string
          content: string
          content_en: string | null
          created_at: string
          id: string
          is_published: boolean
          school_id: string
          title: string
          title_en: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          branch_id: string
          content: string
          content_en?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          school_id: string
          title: string
          title_en?: string | null
          updated_at?: string
        }
        Update: {
          attachment_url?: string | null
          branch_id?: string
          content?: string
          content_en?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          school_id?: string
          title?: string
          title_en?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_branch_school_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "announcements_school_id_fkey"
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
          marked_by_staff_id: string | null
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
          marked_by_staff_id?: string | null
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
          marked_by_staff_id?: string | null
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
            foreignKeyName: "attendance_marked_by_staff_id_fkey"
            columns: ["marked_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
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
            referencedRelation: "exam_result_reports"
            referencedColumns: ["student_id"]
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
      campuses: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          country: string | null
          created_at: string
          district: string | null
          id: string
          logo_path: string | null
          name: string
          owner_user_id: string
          physical_address: string | null
          region: string | null
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          district?: string | null
          id?: string
          logo_path?: string | null
          name: string
          owner_user_id: string
          physical_address?: string | null
          region?: string | null
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          district?: string | null
          id?: string
          logo_path?: string | null
          name?: string
          owner_user_id?: string
          physical_address?: string | null
          region?: string | null
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      class_combinations: {
        Row: {
          academic_year_id: string
          branch_id: string
          class_id: string
          code: string
          created_at: string
          id: string
          name: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          branch_id: string
          class_id: string
          code: string
          created_at?: string
          id?: string
          name: string
          school_id: string
        }
        Update: {
          academic_year_id?: string
          branch_id?: string
          class_id?: string
          code?: string
          created_at?: string
          id?: string
          name?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_combinations_branch_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "class_combinations_class_fk"
            columns: ["class_id", "school_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "class_combinations_year_fk"
            columns: ["academic_year_id", "branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id", "branch_id", "school_id"]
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
      combination_subjects: {
        Row: {
          academic_year_id: string
          branch_id: string
          class_id: string
          combination_id: string
          created_at: string
          id: string
          school_id: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          branch_id: string
          class_id: string
          combination_id: string
          created_at?: string
          id?: string
          school_id: string
          subject_id: string
        }
        Update: {
          academic_year_id?: string
          branch_id?: string
          class_id?: string
          combination_id?: string
          created_at?: string
          id?: string
          school_id?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "combination_subjects_branch_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "combination_subjects_combination_fk"
            columns: [
              "combination_id",
              "class_id",
              "school_id",
              "branch_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "class_combinations"
            referencedColumns: [
              "id",
              "class_id",
              "school_id",
              "branch_id",
              "academic_year_id",
            ]
          },
          {
            foreignKeyName: "combination_subjects_subject_fk"
            columns: ["subject_id", "school_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      curriculum_subjects: {
        Row: {
          code: string
          created_at: string
          curriculum_year: number
          id: string
          is_active: boolean
          learning_area: string
          level: Database["public"]["Enums"]["education_level"]
          name: string
          requirement: string
          sort_order: number
          source_url: string
          stream: string
          subject_kind: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          curriculum_year?: number
          id?: string
          is_active?: boolean
          learning_area: string
          level: Database["public"]["Enums"]["education_level"]
          name: string
          requirement: string
          sort_order?: number
          source_url: string
          stream?: string
          subject_kind?: string
        }
        Update: {
          code?: string
          created_at?: string
          curriculum_year?: number
          id?: string
          is_active?: boolean
          learning_area?: string
          level?: Database["public"]["Enums"]["education_level"]
          name?: string
          requirement?: string
          sort_order?: number
          source_url?: string
          stream?: string
          subject_kind?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          branch_id: string
          created_at: string
          description: string | null
          description_en: string | null
          event_date: string
          id: string
          image_url: string | null
          is_published: boolean
          school_id: string
          title: string
          title_en: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          description?: string | null
          description_en?: string | null
          event_date: string
          id?: string
          image_url?: string | null
          is_published?: boolean
          school_id: string
          title: string
          title_en?: string | null
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          description?: string | null
          description_en?: string | null
          event_date?: string
          id?: string
          image_url?: string | null
          is_published?: boolean
          school_id?: string
          title?: string
          title_en?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_branch_school_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "events_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_result_audit: {
        Row: {
          action: string
          actor_staff_id: string | null
          actor_user_id: string | null
          branch_id: string
          changed_at: string
          exam_id: string
          exam_result_id: string | null
          id: number
          new_marks: number | null
          previous_marks: number | null
          school_id: string
          student_id: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_staff_id?: string | null
          actor_user_id?: string | null
          branch_id: string
          changed_at?: string
          exam_id: string
          exam_result_id?: string | null
          id?: never
          new_marks?: number | null
          previous_marks?: number | null
          school_id: string
          student_id: string
          subject_id: string
        }
        Update: {
          action?: string
          actor_staff_id?: string | null
          actor_user_id?: string | null
          branch_id?: string
          changed_at?: string
          exam_id?: string
          exam_result_id?: string | null
          id?: never
          new_marks?: number | null
          previous_marks?: number | null
          school_id?: string
          student_id?: string
          subject_id?: string
        }
        Relationships: []
      }
      exam_results: {
        Row: {
          branch_id: string
          created_at: string
          entered_by: string | null
          entered_by_staff_id: string | null
          exam_id: string
          grade: string | null
          id: string
          marks: number
          remarks: string | null
          result_request_subject_id: string | null
          school_id: string
          student_id: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          entered_by?: string | null
          entered_by_staff_id?: string | null
          exam_id: string
          grade?: string | null
          id?: string
          marks: number
          remarks?: string | null
          result_request_subject_id?: string | null
          school_id: string
          student_id: string
          subject_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          entered_by?: string | null
          entered_by_staff_id?: string | null
          exam_id?: string
          grade?: string | null
          id?: string
          marks?: number
          remarks?: string | null
          result_request_subject_id?: string | null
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
            foreignKeyName: "exam_results_entered_by_staff_id_fkey"
            columns: ["entered_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_results_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_result_reports"
            referencedColumns: ["exam_id"]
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
            foreignKeyName: "exam_results_request_subject_scope_fk"
            columns: ["result_request_subject_id", "school_id"]
            isOneToOne: false
            referencedRelation: "result_request_subjects"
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
            referencedRelation: "exam_result_reports"
            referencedColumns: ["student_id"]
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
      library: {
        Row: {
          branch_id: string
          created_at: string
          file_type: string
          file_url: string
          form: string | null
          id: string
          is_published: boolean
          school_id: string
          subject: string | null
          subject_en: string | null
          title: string
          title_en: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          file_type?: string
          file_url: string
          form?: string | null
          id?: string
          is_published?: boolean
          school_id: string
          subject?: string | null
          subject_en?: string | null
          title: string
          title_en?: string | null
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          file_type?: string
          file_url?: string
          form?: string | null
          id?: string
          is_published?: boolean
          school_id?: string
          subject?: string | null
          subject_en?: string | null
          title?: string
          title_en?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_branch_school_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "library_school_id_fkey"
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
      mongo_document_refs: {
        Row: {
          branch_id: string
          created_at: string
          created_by: string
          created_by_kind: string
          deleted_at: string | null
          mongo_document_id: string
          namespace: string
          school_id: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          created_by: string
          created_by_kind: string
          deleted_at?: string | null
          mongo_document_id: string
          namespace: string
          school_id: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          created_by?: string
          created_by_kind?: string
          deleted_at?: string | null
          mongo_document_id?: string
          namespace?: string
          school_id?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mongo_document_refs_branch_school_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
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
      result_request_students: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          request_subject_id: string
          school_id: string
          student_id: string
          student_name_snapshot: string
          student_number_snapshot: string
          teacher_id: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          request_subject_id: string
          school_id: string
          student_id: string
          student_name_snapshot: string
          student_number_snapshot: string
          teacher_id?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          request_subject_id?: string
          school_id?: string
          student_id?: string
          student_name_snapshot?: string
          student_number_snapshot?: string
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "result_request_students_branch_scope_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_request_students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_request_students_student_scope_fk"
            columns: ["student_id", "school_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_request_students_subject_scope_fk"
            columns: ["request_subject_id", "school_id"]
            isOneToOne: false
            referencedRelation: "result_request_subjects"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_request_students_teacher_scope_fk"
            columns: ["teacher_id", "school_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      result_request_subjects: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          max_marks: number | null
          request_id: string
          school_id: string
          status: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          max_marks?: number | null
          request_id: string
          school_id: string
          status?: string
          subject_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          max_marks?: number | null
          request_id?: string
          school_id?: string
          status?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "result_request_subjects_branch_scope_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_request_subjects_request_scope_fk"
            columns: ["request_id", "school_id"]
            isOneToOne: false
            referencedRelation: "exam_result_reports"
            referencedColumns: ["request_id", "school_id"]
          },
          {
            foreignKeyName: "result_request_subjects_request_scope_fk"
            columns: ["request_id", "school_id"]
            isOneToOne: false
            referencedRelation: "result_request_progress"
            referencedColumns: ["request_id", "school_id"]
          },
          {
            foreignKeyName: "result_request_subjects_request_scope_fk"
            columns: ["request_id", "school_id"]
            isOneToOne: false
            referencedRelation: "result_requests"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_request_subjects_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_request_subjects_subject_scope_fk"
            columns: ["subject_id", "school_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      result_requests: {
        Row: {
          academic_year_id: string
          approved_at: string | null
          approved_by_staff_id: string | null
          branch_id: string
          class_id: string
          created_at: string
          created_by_staff_id: string | null
          created_by_user_id: string | null
          due_at: string | null
          exam_date: string | null
          exam_id: string
          exam_type: string
          grading_scale: NonNullable<Json>
          id: string
          instructions: string
          max_marks: number
          published_at: string | null
          reviewed_at: string | null
          reviewed_by_staff_id: string | null
          school_id: string
          status: string
          submitted_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          approved_at?: string | null
          approved_by_staff_id?: string | null
          branch_id: string
          class_id: string
          created_at?: string
          created_by_staff_id?: string | null
          created_by_user_id?: string | null
          due_at?: string | null
          exam_date?: string | null
          exam_id: string
          exam_type?: string
          grading_scale?: NonNullable<Json>
          id?: string
          instructions?: string
          max_marks?: number
          published_at?: string | null
          reviewed_at?: string | null
          reviewed_by_staff_id?: string | null
          school_id: string
          status?: string
          submitted_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          academic_year_id?: string
          approved_at?: string | null
          approved_by_staff_id?: string | null
          branch_id?: string
          class_id?: string
          created_at?: string
          created_by_staff_id?: string | null
          created_by_user_id?: string | null
          due_at?: string | null
          exam_date?: string | null
          exam_id?: string
          exam_type?: string
          grading_scale?: NonNullable<Json>
          id?: string
          instructions?: string
          max_marks?: number
          published_at?: string | null
          reviewed_at?: string | null
          reviewed_by_staff_id?: string | null
          school_id?: string
          status?: string
          submitted_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "result_requests_approved_by_staff_id_fkey"
            columns: ["approved_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_requests_branch_school_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_requests_class_scope_fk"
            columns: ["class_id", "school_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_requests_created_by_staff_id_fkey"
            columns: ["created_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_requests_exam_scope_fk"
            columns: ["exam_id", "school_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_requests_reviewed_by_staff_id_fkey"
            columns: ["reviewed_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_requests_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_requests_year_scope_fk"
            columns: ["academic_year_id", "branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id", "branch_id", "school_id"]
          },
        ]
      }
      school_domains: {
        Row: {
          created_at: string
          dnshe_record_id: string | null
          hostname: string
          id: string
          last_error: string | null
          pages_domain_id: string | null
          school_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dnshe_record_id?: string | null
          hostname: string
          id?: string
          last_error?: string | null
          pages_domain_id?: string | null
          school_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dnshe_record_id?: string | null
          hostname?: string
          id?: string
          last_error?: string | null
          pages_domain_id?: string | null
          school_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_domains_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: true
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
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
      school_site_domains: {
        Row: {
          created_at: string
          dnshe_record_id: string | null
          education_level: Database["public"]["Enums"]["education_level"]
          hostname: string
          id: string
          last_error: string | null
          pages_domain_id: string | null
          school_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dnshe_record_id?: string | null
          education_level: Database["public"]["Enums"]["education_level"]
          hostname: string
          id?: string
          last_error?: string | null
          pages_domain_id?: string | null
          school_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dnshe_record_id?: string | null
          education_level?: Database["public"]["Enums"]["education_level"]
          hostname?: string
          id?: string
          last_error?: string | null
          pages_domain_id?: string | null
          school_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_site_domains_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_site_ready_email_deliveries: {
        Row: {
          attempts: number
          created_at: string
          hostname: string
          id: string
          last_error: string | null
          owner_user_id: string
          recipient_email: string
          school_id: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          hostname: string
          id?: string
          last_error?: string | null
          owner_user_id: string
          recipient_email: string
          school_id: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          hostname?: string
          id?: string
          last_error?: string | null
          owner_user_id?: string
          recipient_email?: string
          school_id?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_site_ready_email_deliveries_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: true
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          about: string | null
          campus_id: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          district: string | null
          facebook_url: string | null
          founded_year: number | null
          headteacher_name: string | null
          id: string
          instagram_url: string | null
          logo_path: string | null
          mission: string | null
          motto: string | null
          name: string
          owner_user_id: string
          physical_address: string | null
          postal_address: string | null
          reg_advanced: string | null
          reg_primary: string | null
          reg_secondary: string | null
          region: string | null
          registration_number: string | null
          registration_type: Database["public"]["Enums"]["school_registration_type"]
          slug: string
          status: string
          tiktok_url: string | null
          trial_ends_at: string
          trial_started_at: string
          updated_at: string
          vision: string | null
          website_url: string | null
          whatsapp_group_url: string | null
          whatsapp_phone: string | null
          x_url: string | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          campus_id?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          district?: string | null
          facebook_url?: string | null
          founded_year?: number | null
          headteacher_name?: string | null
          id?: string
          instagram_url?: string | null
          logo_path?: string | null
          mission?: string | null
          motto?: string | null
          name: string
          owner_user_id: string
          physical_address?: string | null
          postal_address?: string | null
          reg_advanced?: string | null
          reg_primary?: string | null
          reg_secondary?: string | null
          region?: string | null
          registration_number?: string | null
          registration_type?: Database["public"]["Enums"]["school_registration_type"]
          slug: string
          status?: string
          tiktok_url?: string | null
          trial_ends_at?: string
          trial_started_at?: string
          updated_at?: string
          vision?: string | null
          website_url?: string | null
          whatsapp_group_url?: string | null
          whatsapp_phone?: string | null
          x_url?: string | null
          youtube_url?: string | null
        }
        Update: {
          about?: string | null
          campus_id?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          district?: string | null
          facebook_url?: string | null
          founded_year?: number | null
          headteacher_name?: string | null
          id?: string
          instagram_url?: string | null
          logo_path?: string | null
          mission?: string | null
          motto?: string | null
          name?: string
          owner_user_id?: string
          physical_address?: string | null
          postal_address?: string | null
          reg_advanced?: string | null
          reg_primary?: string | null
          reg_secondary?: string | null
          region?: string | null
          registration_number?: string | null
          registration_type?: Database["public"]["Enums"]["school_registration_type"]
          slug?: string
          status?: string
          tiktok_url?: string | null
          trial_ends_at?: string
          trial_started_at?: string
          updated_at?: string
          vision?: string | null
          website_url?: string | null
          whatsapp_group_url?: string | null
          whatsapp_phone?: string | null
          x_url?: string | null
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "schools_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_accounts: {
        Row: {
          branch_id: string
          created_at: string
          created_by: string
          display_name: string
          id: string
          login_number: number
          owner_user_id: string
          role: string
          school_id: string
          status: string
          teacher_id: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          created_by: string
          display_name: string
          id?: string
          login_number?: never
          owner_user_id: string
          role: string
          school_id: string
          status?: string
          teacher_id?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string
          created_by?: string
          display_name?: string
          id?: string
          login_number?: never
          owner_user_id?: string
          role?: string
          school_id?: string
          status?: string
          teacher_id?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_accounts_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_accounts_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_accounts_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_conversation_members: {
        Row: {
          branch_id: string
          conversation_id: string
          id: string
          joined_at: string
          last_read_at: string | null
          school_id: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          conversation_id: string
          id?: string
          joined_at?: string
          last_read_at?: string | null
          school_id: string
          staff_id: string
        }
        Update: {
          branch_id?: string
          conversation_id?: string
          id?: string
          joined_at?: string
          last_read_at?: string | null
          school_id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_conversation_members_branch_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "staff_conversation_members_conversation_fk"
            columns: ["conversation_id", "school_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "staff_conversations"
            referencedColumns: ["id", "school_id", "branch_id"]
          },
          {
            foreignKeyName: "staff_conversation_members_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_conversations: {
        Row: {
          branch_id: string
          conversation_type: string
          created_at: string
          created_by_staff_id: string
          id: string
          last_message_at: string | null
          school_id: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          conversation_type?: string
          created_at?: string
          created_by_staff_id: string
          id?: string
          last_message_at?: string | null
          school_id: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          branch_id?: string
          conversation_type?: string
          created_at?: string
          created_by_staff_id?: string
          id?: string
          last_message_at?: string | null
          school_id?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_conversations_branch_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "staff_conversations_created_by_staff_id_fkey"
            columns: ["created_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_conversations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_credentials: {
        Row: {
          failed_attempts: number
          locked_until: string | null
          password_hash: string
          password_lookup_hash: string
          password_salt: string
          staff_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          failed_attempts?: number
          locked_until?: string | null
          password_hash: string
          password_lookup_hash: string
          password_salt: string
          staff_id: string
          updated_at?: string
        }
        Update: {
          failed_attempts?: number
          locked_until?: string | null
          password_hash?: string
          password_lookup_hash?: string
          password_salt?: string
          staff_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_credentials_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: true
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_login_attempts: {
        Row: {
          client_key: string
          failed_attempts: number
          locked_until: string | null
          updated_at: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          client_key: string
          failed_attempts?: number
          locked_until?: string | null
          updated_at?: string
          window_started_at?: string
        }
        Update: {
          client_key?: string
          failed_attempts?: number
          locked_until?: string | null
          updated_at?: string
          window_started_at?: string
        }
        Relationships: []
      }
      staff_messages: {
        Row: {
          body: string
          branch_id: string
          conversation_id: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          school_id: string
          sender_staff_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          branch_id: string
          conversation_id: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          school_id: string
          sender_staff_id: string
        }
        Update: {
          body?: string
          branch_id?: string
          conversation_id?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          school_id?: string
          sender_staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_messages_branch_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "staff_messages_conversation_fk"
            columns: ["conversation_id", "school_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "staff_conversations"
            referencedColumns: ["id", "school_id", "branch_id"]
          },
          {
            foreignKeyName: "staff_messages_sender_staff_id_fkey"
            columns: ["sender_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_notifications: {
        Row: {
          branch_id: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          message: string
          notification_type: string
          read_at: string | null
          recipient_staff_id: string
          school_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          message: string
          notification_type?: string
          read_at?: string | null
          recipient_staff_id: string
          school_id: string
          title: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          message?: string
          notification_type?: string
          read_at?: string | null
          recipient_staff_id?: string
          school_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_notifications_branch_scope_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "staff_notifications_recipient_staff_id_fkey"
            columns: ["recipient_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_notifications_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          ip_hash: string | null
          last_seen_at: string
          revoked_at: string | null
          staff_id: string
          token_hash: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          ip_hash?: string | null
          last_seen_at?: string
          revoked_at?: string | null
          staff_id: string
          token_hash: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          ip_hash?: string | null
          last_seen_at?: string
          revoked_at?: string | null
          staff_id?: string
          token_hash?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_sessions_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      student_enrollments: {
        Row: {
          academic_year_id: string
          branch_id: string
          class_id: string
          combination_id: string | null
          enrolled_at: string
          id: string
          school_id: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          branch_id: string
          class_id: string
          combination_id?: string | null
          enrolled_at?: string
          id?: string
          school_id: string
          status?: string
          student_id: string
        }
        Update: {
          academic_year_id?: string
          branch_id?: string
          class_id?: string
          combination_id?: string | null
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
            foreignKeyName: "student_enrollments_combination_scope_fk"
            columns: [
              "combination_id",
              "class_id",
              "school_id",
              "branch_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "class_combinations"
            referencedColumns: [
              "id",
              "class_id",
              "school_id",
              "branch_id",
              "academic_year_id",
            ]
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
            referencedRelation: "exam_result_reports"
            referencedColumns: ["student_id"]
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
            foreignKeyName: "subjects_catalog_subject_id_fkey"
            columns: ["catalog_subject_id"]
            isOneToOne: false
            referencedRelation: "curriculum_subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subjects_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_subjects: {
        Row: {
          branch_id: string
          class_id: string
          combination_id: string | null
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
          combination_id?: string | null
          created_at?: string
          id?: string
          school_id: string
          subject_id: string
          teacher_id: string
        }
        Update: {
          branch_id?: string
          class_id?: string
          combination_id?: string | null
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
            foreignKeyName: "teacher_subjects_combination_scope_fk"
            columns: ["combination_id", "class_id", "school_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "class_combinations"
            referencedColumns: ["id", "class_id", "school_id", "branch_id"]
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
      welcome_email_deliveries: {
        Row: {
          created_at: string
          email: string
          error_message: string | null
          sent_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          error_message?: string | null
          sent_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          error_message?: string | null
          sent_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      exam_result_reports: {
        Row: {
          academic_year_id: string | null
          average_percent: number | null
          branch_id: string | null
          class_id: string | null
          class_name: string | null
          class_position: number | null
          combination_code: string | null
          combination_id: string | null
          exam_date: string | null
          exam_id: string | null
          exam_name: string | null
          exam_title: string | null
          exam_type: string | null
          gender: Database["public"]["Enums"]["person_gender"] | null
          level: Database["public"]["Enums"]["education_level"] | null
          maximum_marks: number | null
          request_id: string | null
          school_id: string | null
          student_id: string | null
          student_name: string | null
          student_number: string | null
          subject_results: Json | null
          total_marks: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "result_requests_branch_school_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_requests_class_scope_fk"
            columns: ["class_id", "school_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_requests_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_requests_year_scope_fk"
            columns: ["academic_year_id", "branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id", "branch_id", "school_id"]
          },
        ]
      }
      result_request_progress: {
        Row: {
          academic_year_id: string | null
          assigned_students: number | null
          branch_id: string | null
          class_id: string | null
          completion_percent: number | null
          due_at: string | null
          exam_id: string | null
          exam_type: string | null
          marks_entered: number | null
          marks_pending: number | null
          request_id: string | null
          request_status: string | null
          request_subject_id: string | null
          school_id: string | null
          subject_id: string | null
          subject_name: string | null
          subject_status: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "result_requests_branch_school_fk"
            columns: ["branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_requests_class_scope_fk"
            columns: ["class_id", "school_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_requests_exam_scope_fk"
            columns: ["exam_id", "school_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "result_requests_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_requests_year_scope_fk"
            columns: ["academic_year_id", "branch_id", "school_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id", "branch_id", "school_id"]
          },
        ]
      }
    }
    Functions: {
      accept_school_invitation: { Args: { p_token: string }; Returns: string }
      create_campus_with_owner: {
        Args: {
          p_contact_email?: string
          p_contact_phone?: string
          p_country?: string
          p_district?: string
          p_levels: Database["public"]["Enums"]["education_level"][]
          p_logo_path?: string
          p_name: string
          p_physical_address?: string
          p_region?: string
          p_slug: string
        }
        Returns: string
      }
      create_school_invitation: {
        Args: {
          p_branch_id: string
          p_email: string
          p_role: Database["public"]["Enums"]["membership_role"]
          p_school_id: string
        }
        Returns: string
      }
      create_school_result_request: {
        Args: {
          p_branch_id: string
          p_created_by_staff_id: string
          p_payload: Json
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
      create_staff_conversation_atomic: {
        Args: {
          p_branch_id: string
          p_conversation_type?: string
          p_creator_staff_id: string
          p_participant_staff_ids: string[]
          p_school_id: string
          p_title?: string
        }
        Returns: string
      }
      list_public_school_announcements: {
        Args: { p_hostname: string; p_school_id: string }
        Returns: {
          attachment_url: string
          content: string
          content_en: string
          created_at: string
          id: string
          school_id: string
          title: string
          title_en: string
        }[]
      }
      list_public_school_events: {
        Args: { p_hostname: string; p_school_id: string }
        Returns: {
          description: string
          description_en: string
          event_date: string
          id: string
          image_url: string
          school_id: string
          title: string
          title_en: string
        }[]
      }
      list_public_school_library: {
        Args: { p_hostname: string; p_school_id: string }
        Returns: {
          created_at: string
          file_type: string
          file_url: string
          form: string
          id: string
          school_id: string
          subject: string
          subject_en: string
          title: string
          title_en: string
        }[]
      }
      list_public_school_teachers: {
        Args: { p_hostname: string }
        Returns: {
          full_name: string
          school_id: string
          subjects: string[]
          teacher_id: string
        }[]
      }
      lookup_public_school_result: {
        Args: { p_hostname: string; p_student_number: string }
        Returns: {
          exam_date: string
          exam_title: string
          exam_type: string
          grade: string
          marks: number
          max_marks: number
          school_id: string
          school_name: string
          student_name: string
          subject_name: string
        }[]
      }
      resolve_public_school_site: {
        Args: { p_hostname: string }
        Returns: {
          about: string
          contact_email: string
          contact_phone: string
          district: string
          education_level: Database["public"]["Enums"]["education_level"]
          facebook_url: string
          founded_year: number
          headteacher_name: string
          instagram_url: string
          logo_path: string
          mission: string
          motto: string
          physical_address: string
          postal_address: string
          region: string
          registration_number: string
          school_id: string
          school_name: string
          school_slug: string
          vision: string
          website_url: string
          whatsapp_phone: string
          youtube_url: string
        }[]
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
  private: {
    Enums: {},
  },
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
