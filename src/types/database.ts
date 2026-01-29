// Database Types based on Supabase Schema

export interface Activity {
  id: string;
  company_id: string;
  contact_id: string | null;
  type_id: number;
  subject: string;
  description: string | null;
  due_at: string | null;
  start_at: string | null;
  end_at: string | null;
  status: string; // default: 'planned'
  outcome: string | null;
  created_by: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityType {
  id: number;
  name: string;
  is_default: boolean;
}

export interface AppUser {
  id: string;
  full_name: string;
  role: 'super-admin' | 'admin' | 'manager' | 'sales_rep' | 'data_entry';
  can_approve_quotes: boolean; // default: false
  created_at: string;
}

export interface Attachment {
  id: string;
  entity_type: string;
  entity_id: string;
  file_name: string;
  file_url: string;
  uploaded_by: string | null;
  uploaded_at: string;
}

export interface Company {
  id: string;
  name: string;
  industry: string | null;
  size_label: string | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  country: string | null;
  city: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  owner_id: string | null;
  status: string; // default: 'prospect'
  source: string | null;
  created_at: string;
  updated_at: string;
}

export interface Contact {
  id: string;
  company_id: string;
  first_name: string;
  last_name: string | null;
  job_title: string | null;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  whatsapp: string | null;
  is_decision_maker: boolean; // default: false
  owner_id: string | null;
  created_at: string;
  updated_at: string;
}


export interface Product {
  id: string;
  name: string;
  sku: string | null;
  category_id: number | null;
  base_price: number | null;
  currency: string; // default: 'USD'
  is_active: boolean; // default: true
  created_at: string;
  updated_at: string;
}

export interface ProductCategory {
  id: number;
  name: string;
}

export interface OpportunityStage {
  id: number;
  name: string;
  order_index: number;
  is_closed: boolean;
  is_won: boolean;
}

export interface Quote {
  id: string;
  contact_id: string | null;
  company_id: string;
  created_by: string | null;
  quote_date: string;
  expiry_date: string | null;
  status: string; // default: 'draft' - can be: 'draft', 'sent', 'pending_approval', 'changes_requested', 'approved', 'rejected'
  total_amount: number; // default: 0
  currency: string; // default: 'USD'
  lost_reason: string | null;
  reviewed_by: string | null; // user who approved/rejected/requested changes
  reviewed_at: string | null; // timestamp of review
  review_comment: string | null; // comment from approver (reject reason or requested changes)
  created_at: string;
  updated_at: string;
}

export interface QuoteItem {
  id: string;
  quote_id: string;
  product_id: string | null;
  description: string | null;
  quantity: number; // default: 1
  unit_price: number;
  discount_percent: number; // default: 0
  line_total: number; // default: 0
}

export interface ActivityEvent {
  id: string;
  company_id: string | null;
  actor_user_id: string | null;
  event_type: string;
  entity_type: string;
  entity_id: string;
  title: string;
  body: string | null;
  data: any; // jsonb
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  event_id: string | null;
  type: string;
  title: string;
  body: string;
  data: any; // jsonb
  read_at: string | null;
  created_at: string;
  sent_at: string | null;
  dedupe_key: string;
}

export interface PushDevice {
  id: string;
  user_id: string;
  expo_push_token: string;
  platform: string | null;
  created_at: string;
  last_seen_at: string;
}

export interface AuditLog {
  id: string;
  created_at: string;
  actor_user_id: string | null;
  action: string;
  table_name: string;
  entity_id: string | null;
  company_id: string | null;
  old_row: any | null; // jsonb
  new_row: any | null; // jsonb
  meta: any; // jsonb
  source: string; // 'db_trigger' | 'client_auth'
}

// Helper types for database operations
export type Database = {
  public: {
    Tables: {
      activity: {
        Row: Activity;
        Insert: Omit<Activity, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Activity, 'id' | 'created_at'>>;
      };
      activity_type: {
        Row: ActivityType;
        Insert: Omit<ActivityType, 'id'>;
        Update: Partial<Omit<ActivityType, 'id'>>;
      };
      app_user: {
        Row: AppUser;
        Insert: Omit<AppUser, 'created_at'>;
        Update: Partial<Omit<AppUser, 'id' | 'created_at'>>;
      };
      attachment: {
        Row: Attachment;
        Insert: Omit<Attachment, 'id' | 'uploaded_at'>;
        Update: Partial<Omit<Attachment, 'id' | 'uploaded_at'>>;
      };
      company: {
        Row: Company;
        Insert: Omit<Company, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Company, 'id' | 'created_at'>>;
      };
      contact: {
        Row: Contact;
        Insert: Omit<Contact, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Contact, 'id' | 'created_at'>>;
      };
      product: {
        Row: Product;
        Insert: Omit<Product, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Product, 'id' | 'created_at'>>;
      };
      product_category: {
        Row: ProductCategory;
        Insert: Omit<ProductCategory, 'id'>;
        Update: Partial<Omit<ProductCategory, 'id'>>;
      };
      quote: {
        Row: Quote;
        Insert: Omit<Quote, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Quote, 'id' | 'created_at'>>;
      };
      quote_item: {
        Row: QuoteItem;
        Insert: Omit<QuoteItem, 'id'>;
        Update: Partial<Omit<QuoteItem, 'id'>>;
      };
      activity_event: {
        Row: ActivityEvent;
        Insert: Omit<ActivityEvent, 'id' | 'created_at'>;
        Update: Partial<Omit<ActivityEvent, 'id' | 'created_at'>>;
      };
      notification: {
        Row: Notification;
        Insert: Omit<Notification, 'id' | 'created_at'>;
        Update: Partial<Omit<Notification, 'id' | 'created_at'>>;
      };
      push_device: {
        Row: PushDevice;
        Insert: Omit<PushDevice, 'id' | 'created_at' | 'last_seen_at'>;
        Update: Partial<Omit<PushDevice, 'id' | 'created_at'>>;
      };
      audit_log: {
        Row: AuditLog;
        Insert: Omit<AuditLog, 'id' | 'created_at'>;
        Update: Partial<Omit<AuditLog, 'id' | 'created_at'>>;
      };
    };
  };
};

