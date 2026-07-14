export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      farming_logs: {
        Row: {
          id: number
          date: string
          business_type: 'NURSERY' | 'ORGANIC_YUJA'
          crop_name: string
          crop_variety: string | null
          growth_stage: string | null
          nursery_stage: string | null
          task_category: 'T01' | 'T02' | 'T03' | 'T04' | 'T05' | 'T06' | 'T07' | 'T08'
          task_detail: string | null
          materials_used: string | null
          input_amount: string | null
          labor_count: number
          weather: string | null
          pest_disease_tags: string[] | null
          greenhouse_id: string | null
          machinery_log: Json | null
          images: string[] | null
          created_at: string
        }
        Insert: {
          id?: number
          date: string
          business_type: 'NURSERY' | 'ORGANIC_YUJA'
          crop_name: string
          crop_variety?: string | null
          growth_stage?: string | null
          nursery_stage?: string | null
          task_category: 'T01' | 'T02' | 'T03' | 'T04' | 'T05' | 'T06' | 'T07' | 'T08'
          task_detail?: string | null
          materials_used?: string | null
          input_amount?: string | null
          labor_count?: number
          weather?: string | null
          pest_disease_tags?: string[] | null
          greenhouse_id?: string | null
          machinery_log?: Json | null
          images?: string[] | null
          created_at?: string
        }
        Update: {
          id?: number
          date?: string
          business_type?: 'NURSERY' | 'ORGANIC_YUJA'
          crop_name?: string
          crop_variety?: string | null
          growth_stage?: string | null
          nursery_stage?: string | null
          task_category?: 'T01' | 'T02' | 'T03' | 'T04' | 'T05' | 'T06' | 'T07' | 'T08'
          task_detail?: string | null
          materials_used?: string | null
          input_amount?: string | null
          labor_count?: number
          weather?: string | null
          pest_disease_tags?: string[] | null
          greenhouse_id?: string | null
          machinery_log?: Json | null
          images?: string[] | null
          created_at?: string
        }
      }
      channels: {
        Row: {
          id: number
          site_id: string
          channel_no: number
          channel_type: 'SHUTTER' | 'VALVE'
          label: string
          status: string
          position_pct: number | null
          is_faulty: boolean
          updated_at: string
        }
        Insert: {
          id?: number
          site_id: string
          channel_no: number
          channel_type: 'SHUTTER' | 'VALVE'
          label: string
          status?: string
          position_pct?: number | null
          is_faulty?: boolean
          updated_at?: string
        }
        Update: {
          id?: number
          site_id?: string
          channel_no?: number
          channel_type?: 'SHUTTER' | 'VALVE'
          label?: string
          status?: string
          position_pct?: number | null
          is_faulty?: boolean
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
