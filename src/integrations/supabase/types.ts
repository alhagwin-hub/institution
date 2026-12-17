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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      about_stack_images: {
        Row: {
          alt: string
          created_at: string
          id: string
          image_url: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alt?: string
          created_at?: string
          id?: string
          image_url: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          alt?: string
          created_at?: string
          id?: string
          image_url?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          kind: string
          ref_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          ref_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          ref_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          author_id: string
          body: string | null
          course_id: string | null
          created_at: string
          id: string
          section_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          section_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          section_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_submissions: {
        Row: {
          assignment_id: string
          audio_url: string | null
          content: string | null
          created_at: string
          feedback: string | null
          file_url: string | null
          grade: number | null
          id: string
          student_note: string | null
          submitted_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          audio_url?: string | null
          content?: string | null
          created_at?: string
          feedback?: string | null
          file_url?: string | null
          grade?: number | null
          id?: string
          student_note?: string | null
          submitted_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assignment_id?: string
          audio_url?: string | null
          content?: string | null
          created_at?: string
          feedback?: string | null
          file_url?: string | null
          grade?: number | null
          id?: string
          student_note?: string | null
          submitted_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_violations: {
        Row: {
          assignment_id: string
          count: number
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          count?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assignment_id?: string
          count?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_violations_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          course_id: string | null
          created_at: string
          description: string | null
          due_at: string | null
          id: string
          is_published: boolean
          max_points: number
          media_kind: string | null
          media_url: string | null
          section_id: string | null
          title: string
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          is_published?: boolean
          max_points?: number
          media_kind?: string | null
          media_url?: string | null
          section_id?: string | null
          title: string
          trainer_id: string
          updated_at?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          is_published?: boolean
          max_points?: number
          media_kind?: string | null
          media_url?: string | null
          section_id?: string | null
          title?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      content_files: {
        Row: {
          created_at: string
          created_by: string
          file_path: string | null
          folder_id: string | null
          id: string
          link_url: string | null
          name: string
          section_id: string
          size_bytes: number | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          file_path?: string | null
          folder_id?: string | null
          id?: string
          link_url?: string | null
          name: string
          section_id: string
          size_bytes?: number | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          file_path?: string | null
          folder_id?: string | null
          id?: string
          link_url?: string | null
          name?: string
          section_id?: string
          size_bytes?: number | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_files_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "content_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_files_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      content_folders: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          parent_id: string | null
          section_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          name: string
          parent_id?: string | null
          section_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          parent_id?: string | null
          section_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_folders_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "content_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_folders_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      course_interests: {
        Row: {
          course_id: string
          created_at: string
          full_name: string
          id: string
          notes: string | null
          phone: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          full_name: string
          id?: string
          notes?: string | null
          phone: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          full_name?: string
          id?: string
          notes?: string | null
          phone?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_interests_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_sections: {
        Row: {
          capacity: number | null
          course_id: string
          created_at: string
          end_date: string | null
          id: string
          is_live: boolean
          meet_passcode: string | null
          meet_url: string | null
          name: string
          notes: string | null
          start_date: string | null
          trainer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capacity?: number | null
          course_id: string
          created_at?: string
          end_date?: string | null
          id?: string
          is_live?: boolean
          meet_passcode?: string | null
          meet_url?: string | null
          name: string
          notes?: string | null
          start_date?: string | null
          trainer_id?: string | null
          updated_at?: string
        }
        Update: {
          capacity?: number | null
          course_id?: string
          created_at?: string
          end_date?: string | null
          id?: string
          is_live?: boolean
          meet_passcode?: string | null
          meet_url?: string | null
          name?: string
          notes?: string | null
          start_date?: string | null
          trainer_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_sections_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_sessions: {
        Row: {
          course_id: string
          created_at: string
          end_time: string | null
          id: string
          location: string | null
          section_id: string | null
          session_date: string
          sort_order: number
          start_time: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          end_time?: string | null
          id?: string
          location?: string | null
          section_id?: string | null
          session_date: string
          sort_order?: number
          start_time?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          end_time?: string | null
          id?: string
          location?: string | null
          section_id?: string | null
          session_date?: string
          sort_order?: number
          start_time?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_sessions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_sessions_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          duration: string | null
          id: string
          image_url: string | null
          manual_payment_url: string | null
          price: string | null
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          image_url?: string | null
          manual_payment_url?: string | null
          price?: string | null
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          image_url?: string | null
          manual_payment_url?: string | null
          price?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollment_forms: {
        Row: {
          agreed: boolean | null
          course_id: string | null
          course_title: string | null
          created_at: string | null
          date_of_birth: string | null
          diploma_form_accepted_at: string | null
          education_level: string | null
          email: string | null
          expected_amount_cents: number | null
          full_name_ar: string | null
          full_name_en: string | null
          id: string
          national_id: string | null
          nationality: string | null
          paid_amount: string | null
          payment_provider: string | null
          payment_status: string | null
          paymob_order_id: string | null
          paymob_transaction_id: string | null
          phone: string | null
          program_start_date: string | null
          tabby_payment_id: string | null
          user_id: string | null
          webhook_received_at: string | null
        }
        ComputedFields: never
        Insert: {
          agreed?: boolean | null
          course_id?: string | null
          course_title?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          diploma_form_accepted_at?: string | null
          education_level?: string | null
          email?: string | null
          expected_amount_cents?: number | null
          full_name_ar?: string | null
          full_name_en?: string | null
          id?: string
          national_id?: string | null
          nationality?: string | null
          paid_amount?: string | null
          payment_provider?: string | null
          payment_status?: string | null
          paymob_order_id?: string | null
          paymob_transaction_id?: string | null
          phone?: string | null
          program_start_date?: string | null
          tabby_payment_id?: string | null
          user_id?: string | null
          webhook_received_at?: string | null
        }
        Update: {
          agreed?: boolean | null
          course_id?: string | null
          course_title?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          diploma_form_accepted_at?: string | null
          education_level?: string | null
          email?: string | null
          expected_amount_cents?: number | null
          full_name_ar?: string | null
          full_name_en?: string | null
          id?: string
          national_id?: string | null
          nationality?: string | null
          paid_amount?: string | null
          payment_provider?: string | null
          payment_status?: string | null
          paymob_order_id?: string | null
          paymob_transaction_id?: string | null
          phone?: string | null
          program_start_date?: string | null
          tabby_payment_id?: string | null
          user_id?: string | null
          webhook_received_at?: string | null
        }
        Relationships: []
      }
      grade_archive: {
        Row: {
          course_id: string | null
          course_title: string | null
          created_at: string
          graded_at: string
          id: string
          item_id: string | null
          kind: string
          max_score: number
          score: number
          section_id: string | null
          section_name: string | null
          source: string
          source_id: string
          status: string
          student_name: string | null
          title: string
          trainer_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          course_title?: string | null
          created_at?: string
          graded_at?: string
          id?: string
          item_id?: string | null
          kind: string
          max_score?: number
          score?: number
          section_id?: string | null
          section_name?: string | null
          source: string
          source_id: string
          status?: string
          student_name?: string | null
          title: string
          trainer_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          course_id?: string | null
          course_title?: string | null
          created_at?: string
          graded_at?: string
          id?: string
          item_id?: string | null
          kind?: string
          max_score?: number
          score?: number
          section_id?: string | null
          section_name?: string | null
          source?: string
          source_id?: string
          status?: string
          student_name?: string | null
          title?: string
          trainer_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      grade_entries: {
        Row: {
          created_at: string
          graded_at: string
          id: string
          kind: string
          max_score: number
          notes: string | null
          score: number
          section_id: string
          title: string
          trainer_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          graded_at?: string
          id?: string
          kind?: string
          max_score?: number
          notes?: string | null
          score?: number
          section_id: string
          title: string
          trainer_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          graded_at?: string
          id?: string
          kind?: string
          max_score?: number
          notes?: string | null
          score?: number
          section_id?: string
          title?: string
          trainer_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grade_entries_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      home_selector_items: {
        Row: {
          course_id: string | null
          created_at: string
          custom_image_url: string | null
          id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          custom_image_url?: string | null
          id?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          custom_image_url?: string | null
          id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_selector_items_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      lecture_recordings: {
        Row: {
          created_at: string
          duration_seconds: number
          id: string
          room_name: string
          section_id: string | null
          storage_path: string | null
          title: string
          trainer_id: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_seconds?: number
          id?: string
          room_name: string
          section_id?: string | null
          storage_path?: string | null
          title?: string
          trainer_id: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          id?: string
          room_name?: string
          section_id?: string | null
          storage_path?: string | null
          title?: string
          trainer_id?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lecture_recordings_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      live_attendance: {
        Row: {
          full_name: string | null
          host_trainer_id: string | null
          id: string
          joined_at: string
          role: string
          room_name: string
          section_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          full_name?: string | null
          host_trainer_id?: string | null
          id?: string
          joined_at?: string
          role?: string
          room_name: string
          section_id?: string | null
          user_id: string
        }
        Update: {
          full_name?: string | null
          host_trainer_id?: string | null
          id?: string
          joined_at?: string
          role?: string
          room_name?: string
          section_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_attendance_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      live_rooms: {
        Row: {
          host_id: string
          is_live: boolean
          room_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          host_id: string
          is_live?: boolean
          room_name: string
          updated_at?: string
        }
        Update: {
          host_id?: string
          is_live?: boolean
          room_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      login_events: {
        Row: {
          created_at: string
          email: string
          error: string | null
          id: string
          ip: string | null
          portal: string | null
          success: boolean
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          error?: string | null
          id?: string
          ip?: string | null
          portal?: string | null
          success: boolean
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          error?: string | null
          id?: string
          ip?: string | null
          portal?: string | null
          success?: boolean
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      news_categories: {
        Row: {
          created_at: string
          description: string
          icon: string
          id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      news_page_settings: {
        Row: {
          hero_subtitle: string
          hero_title: string
          id: number
          section_title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          hero_subtitle?: string
          hero_title?: string
          id?: number
          section_title?: string
          updated_at?: string
        }
        Update: {
          hero_subtitle?: string
          hero_title?: string
          id?: number
          section_title?: string
          updated_at?: string
        }
        Relationships: []
      }
      news_posts: {
        Row: {
          body: string
          category: string
          created_at: string
          created_by: string | null
          event_date: string | null
          id: string
          image_url: string | null
          is_published: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          category: string
          created_at?: string
          created_by?: string | null
          event_date?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          created_by?: string | null
          event_date?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_recipients: {
        Row: {
          created_at: string
          id: string
          notification_id: string
          read_at: string | null
          recipient_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notification_id: string
          read_at?: string | null
          recipient_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notification_id?: string
          read_at?: string | null
          recipient_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_recipients_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          section_id: string | null
          sender_id: string
          sender_role: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          kind?: string
          section_id?: string | null
          sender_id: string
          sender_role: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          section_id?: string | null
          sender_id?: string
          sender_role?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_change_history: {
        Row: {
          changed_by: string | null
          created_at: string
          field_name: string
          id: string
          new_value: string | null
          old_value: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          field_name: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          user_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          field_name?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          agreed_to_terms: boolean
          created_at: string
          date_of_birth: string | null
          education_level: string | null
          enrolled_course_id: string | null
          enrolled_course_title: string | null
          full_name: string
          full_name_ar: string | null
          full_name_en: string | null
          gender: string | null
          id: string
          national_id: string | null
          nationality: string | null
          phone: string
          updated_at: string
          user_id: string
          user_type: string | null
        }
        ComputedFields: never
        Insert: {
          agreed_to_terms?: boolean
          created_at?: string
          date_of_birth?: string | null
          education_level?: string | null
          enrolled_course_id?: string | null
          enrolled_course_title?: string | null
          full_name: string
          full_name_ar?: string | null
          full_name_en?: string | null
          gender?: string | null
          id?: string
          national_id?: string | null
          nationality?: string | null
          phone: string
          updated_at?: string
          user_id: string
          user_type?: string | null
        }
        Update: {
          agreed_to_terms?: boolean
          created_at?: string
          date_of_birth?: string | null
          education_level?: string | null
          enrolled_course_id?: string | null
          enrolled_course_title?: string | null
          full_name?: string
          full_name_ar?: string | null
          full_name_en?: string | null
          gender?: string | null
          id?: string
          national_id?: string | null
          nationality?: string | null
          phone?: string
          updated_at?: string
          user_id?: string
          user_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_enrolled_course_id_fkey"
            columns: ["enrolled_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_assignments: {
        Row: {
          created_at: string
          id: string
          quiz_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          quiz_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          quiz_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_assignments_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_grading_drafts: {
        Row: {
          feedback: NonNullable<Json>
          grading_error: string | null
          grading_status: string
          marks: NonNullable<Json>
          score: number
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          feedback?: NonNullable<Json>
          grading_error?: string | null
          grading_status?: string
          marks?: NonNullable<Json>
          score?: number
          submission_id: string
        }
        Update: {
          feedback?: NonNullable<Json>
          grading_error?: string | null
          grading_status?: string
          marks?: NonNullable<Json>
          score?: number
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_grading_drafts_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: true
            referencedRelation: "quiz_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          correct_index: number | null
          correct_text: string | null
          created_at: string
          id: string
          media_kind: string | null
          media_url: string | null
          options: NonNullable<Json>
          points: number
          question: string
          question_type: string
          quiz_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          correct_index?: number | null
          correct_text?: string | null
          created_at?: string
          id?: string
          media_kind?: string | null
          media_url?: string | null
          options?: NonNullable<Json>
          points?: number
          question: string
          question_type?: string
          quiz_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          correct_index?: number | null
          correct_text?: string | null
          created_at?: string
          id?: string
          media_kind?: string | null
          media_url?: string | null
          options?: NonNullable<Json>
          points?: number
          question?: string
          question_type?: string
          quiz_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_submissions: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          id: string
          marks: NonNullable<Json>
          needs_review: boolean
          quiz_id: string
          score: number
          submitted_at: string
          total: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          id?: string
          marks?: NonNullable<Json>
          needs_review?: boolean
          quiz_id: string
          score?: number
          submitted_at?: string
          total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          id?: string
          marks?: NonNullable<Json>
          needs_review?: boolean
          quiz_id?: string
          score?: number
          submitted_at?: string
          total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_submissions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_templates: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number | null
          id: string
          kind: string
          questions: NonNullable<Json>
          title: string
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          kind?: string
          questions?: NonNullable<Json>
          title: string
          trainer_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          kind?: string
          questions?: NonNullable<Json>
          title?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      quiz_violations: {
        Row: {
          count: number
          created_at: string
          id: string
          quiz_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          created_at?: string
          id?: string
          quiz_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          count?: number
          created_at?: string
          id?: string
          quiz_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_violations_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          course_id: string | null
          created_at: string
          description: string | null
          due_at: string | null
          duration_minutes: number | null
          id: string
          is_published: boolean
          kind: string
          section_id: string | null
          starts_at: string | null
          title: string
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          duration_minutes?: number | null
          id?: string
          is_published?: boolean
          kind?: string
          section_id?: string | null
          starts_at?: string | null
          title: string
          trainer_id: string
          updated_at?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          duration_minutes?: number | null
          id?: string
          is_published?: boolean
          kind?: string
          section_id?: string | null
          starts_at?: string | null
          title?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quizzes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quizzes_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      recording_attachments: {
        Row: {
          created_at: string
          created_by: string
          file_url: string | null
          id: string
          kind: string
          link_url: string | null
          note: string | null
          recording_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          file_url?: string | null
          id?: string
          kind?: string
          link_url?: string | null
          note?: string | null
          recording_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          file_url?: string | null
          id?: string
          kind?: string
          link_url?: string | null
          note?: string | null
          recording_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recording_attachments_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "lecture_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      section_students: {
        Row: {
          created_at: string
          id: string
          section_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          section_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          section_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "section_students_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      session_attendance: {
        Row: {
          created_at: string
          id: string
          session_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          session_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          session_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "course_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      skill_progress: {
        Row: {
          created_at: string
          id: string
          note: string | null
          percent: number
          section_id: string
          skill: string
          trainer_id: string
          updated_at: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          percent?: number
          section_id: string
          skill: string
          trainer_id: string
          updated_at?: string
          user_id: string
          week_start?: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          percent?: number
          section_id?: string
          skill?: string
          trainer_id?: string
          updated_at?: string
          user_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_progress_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      student_highlights: {
        Row: {
          created_at: string
          id: string
          reason: string | null
          section_id: string
          trainer_id: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason?: string | null
          section_id: string
          trainer_id: string
          user_id: string
          week_start?: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string | null
          section_id?: string
          trainer_id?: string
          user_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_highlights_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      student_points: {
        Row: {
          created_at: string
          id: string
          points: number
          reason: string | null
          section_id: string
          trainer_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          points?: number
          reason?: string | null
          section_id: string
          trainer_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points?: number
          reason?: string | null
          section_id?: string
          trainer_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_points_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      study_plan_items: {
        Row: {
          content: string | null
          created_at: string
          day_date: string | null
          day_label: string | null
          file_name: string | null
          file_url: string | null
          id: string
          section_id: string
          sort_order: number
          title: string
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          day_date?: string | null
          day_label?: string | null
          file_name?: string | null
          file_url?: string | null
          id?: string
          section_id: string
          sort_order?: number
          title: string
          trainer_id: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          day_date?: string | null
          day_label?: string | null
          file_name?: string | null
          file_url?: string | null
          id?: string
          section_id?: string
          sort_order?: number
          title?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_plan_items_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          comment: string
          course_title: string | null
          created_at: string
          full_name: string
          id: string
          rating: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          course_title?: string | null
          created_at?: string
          full_name: string
          id?: string
          rating: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string
          course_title?: string | null
          created_at?: string
          full_name?: string
          id?: string
          rating?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      worksheets: {
        Row: {
          audience: string
          audio_url: string | null
          course_id: string | null
          created_at: string
          created_by: string
          description: string | null
          file_url: string | null
          id: string
          is_public: boolean
          level: string | null
          link_url: string | null
          section_id: string | null
          source: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          audio_url?: string | null
          course_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          file_url?: string | null
          id?: string
          is_public?: boolean
          level?: string | null
          link_url?: string | null
          section_id?: string | null
          source?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          audio_url?: string | null
          course_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          file_url?: string | null
          id?: string
          is_public?: boolean
          level?: string | null
          link_url?: string | null
          section_id?: string | null
          source?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "worksheets_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worksheets_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      zoom_meetings: {
        Row: {
          ended_at: string | null
          id: string
          meeting_id: string
          meeting_uuid: string | null
          section_id: string
          started_at: string
          topic: string | null
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          ended_at?: string | null
          id?: string
          meeting_id: string
          meeting_uuid?: string | null
          section_id: string
          started_at?: string
          topic?: string | null
          trainer_id: string
        }
        Update: {
          ended_at?: string | null
          id?: string
          meeting_id?: string
          meeting_uuid?: string | null
          section_id?: string
          started_at?: string
          topic?: string | null
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "zoom_meetings_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      zoom_presence: {
        Row: {
          full_name: string | null
          id: string
          joined_at: string
          last_seen_at: string
          meeting_row_id: string
          role: string
          total_seconds: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          full_name?: string | null
          id?: string
          joined_at?: string
          last_seen_at?: string
          meeting_row_id: string
          role?: string
          total_seconds?: number
          user_id: string
        }
        Update: {
          full_name?: string | null
          id?: string
          joined_at?: string
          last_seen_at?: string
          meeting_row_id?: string
          role?: string
          total_seconds?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "zoom_presence_meeting_row_id_fkey"
            columns: ["meeting_row_id"]
            isOneToOne: false
            referencedRelation: "zoom_meetings"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_testimonials: {
        Row: {
          comment: string | null
          course_title: string | null
          created_at: string | null
          full_name: string | null
          id: string | null
          rating: number | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          course_title?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          rating?: number | null
        }
        Update: {
          comment?: string | null
          course_title?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          rating?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      approve_quiz_result: {
        Args: { _marks: Json; _quiz_id: string; _user_id: string }
        Returns: undefined
      }
      bump_assignment_violation: {
        Args: { _assignment_id: string }
        Returns: number
      }
      bump_quiz_violation: { Args: { _quiz_id: string }; Returns: number }
      can_read_course_material: {
        Args: { _path: string; _user_id: string }
        Returns: boolean
      }
      can_read_quiz_media: {
        Args: { _path: string; _user_id: string }
        Returns: boolean
      }
      can_view_notification: {
        Args: { _notification_id: string; _user_id: string }
        Returns: boolean
      }
      delete_section: { Args: { _section_id: string }; Returns: undefined }
      get_quiz_grading_drafts: { Args: { _quiz_id: string }; Returns: Json }
      get_quiz_questions_for_student: {
        Args: { _quiz_id: string }
        Returns: {
          id: string
          media_kind: string
          media_url: string
          options: Json
          points: number
          question: string
          question_type: string
          sort_order: number
        }[]
      }
      get_student_candidates: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          full_name_ar: string
          full_name_en: string
          phone: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_assignment_owner: {
        Args: { _assignment_id: string; _user_id: string }
        Returns: boolean
      }
      is_assignment_visible: {
        Args: { _assignment_id: string; _user_id: string }
        Returns: boolean
      }
      is_interested_in_trainer_course: {
        Args: { _trainer_id: string; _user_id: string }
        Returns: boolean
      }
      is_my_trainer: { Args: { _profile_user_id: string }; Returns: boolean }
      is_quiz_assigned: {
        Args: { _quiz_id: string; _user_id: string }
        Returns: boolean
      }
      is_quiz_owner: {
        Args: { _quiz_id: string; _user_id: string }
        Returns: boolean
      }
      is_section_trainer: {
        Args: { _section_id: string; _user_id: string }
        Returns: boolean
      }
      is_student_in_section: {
        Args: { _section_id: string; _user_id: string }
        Returns: boolean
      }
      is_trainer_of_student: {
        Args: { _student_id: string; _trainer_id: string }
        Returns: boolean
      }
      join_meet: { Args: { _section_id: string }; Returns: string }
      quiz_grading_attachment_owned: {
        Args: { _owner_id: string; _path: string }
        Returns: boolean
      }
      reset_quiz_attempt: {
        Args: { _quiz_id: string; _user_id: string }
        Returns: undefined
      }
      save_quiz_ai_draft: {
        Args: { _feedback: Json; _marks: Json; _submission_id: string }
        Returns: undefined
      }
      send_admin_notification: {
        Args: {
          _audience: string
          _body: string
          _kind?: string
          _recipient_id: string
          _title: string
        }
        Returns: number
      }
      send_notification: {
        Args: {
          _body: string
          _kind?: string
          _recipient_id: string
          _section_id?: string
          _title: string
        }
        Returns: string
      }
      send_section_notification: {
        Args: {
          _body: string
          _kind?: string
          _section_id: string
          _title: string
        }
        Returns: number
      }
      session_belongs_to_trainer: {
        Args: { _session_id: string; _trainer_id: string }
        Returns: boolean
      }
      submit_quiz: {
        Args: { _answers: Json; _quiz_id: string }
        Returns: {
          score: number
          total: number
        }[]
      }
      trainer_set_student_course: {
        Args: { _course_id: string; _student_id: string }
        Returns: undefined
      }
      trainer_set_student_program: {
        Args: { _student_id: string; _title: string }
        Returns: undefined
      }
      zoom_heartbeat: { Args: { _meeting_row_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user" | "trainer" | "marketing"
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
      app_role: ["admin", "user", "trainer", "marketing"],
    },
  },
} as const
