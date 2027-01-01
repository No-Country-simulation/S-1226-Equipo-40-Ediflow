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
    graphql_public: {
        Tables: {
            [_ in never]: never
        }
        Views: {
            [_ in never]: never
        }
        Functions: {
            graphql: {
                Args: {
                    extensions?: Json
                    operationName?: string
                    query?: string
                    variables?: Json
                }
                Returns: Json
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
            activity_event: {
                Row: {
                    actor_id: string | null
                    created_at: string
                    detail: Json | null
                    event_type: string
                    id: string
                    property_id: string
                    ref_id: string
                    ref_type: string
                    unit_id: string | null
                }
                ComputedFields: never
                Insert: {
                    actor_id?: string | null
                    created_at?: string
                    detail?: Json | null
                    event_type: string
                    id?: string
                    property_id: string
                    ref_id: string
                    ref_type: string
                    unit_id?: string | null
                }
                Update: {
                    actor_id?: string | null
                    created_at?: string
                    detail?: Json | null
                    event_type?: string
                    id?: string
                    property_id?: string
                    ref_id?: string
                    ref_type?: string
                    unit_id?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "activity_event_actor_id_fkey"
                        columns: ["actor_id"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "activity_event_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "activity_event_unit_id_fkey"
                        columns: ["unit_id"]
                        isOneToOne: false
                        referencedRelation: "private_unit"
                        referencedColumns: ["id"]
                    },
                ]
            }
            common_area: {
                Row: {
                    code: string
                    created_at: string
                    id: string
                    is_active: boolean
                    location_id: string | null
                    name: string
                    property_id: string
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    code: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    location_id?: string | null
                    name: string
                    property_id: string
                    updated_at?: string
                }
                Update: {
                    code?: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    location_id?: string | null
                    name?: string
                    property_id?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "common_area_location_id_fkey"
                        columns: ["location_id"]
                        isOneToOne: false
                        referencedRelation: "location"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "common_area_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                ]
            }
            config_option: {
                Row: {
                    category: string
                    code: string
                    created_at: string
                    id: string
                    is_active: boolean
                    name: string
                    property_id: string
                    sort_order: number | null
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    category: string
                    code: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    name: string
                    property_id: string
                    sort_order?: number | null
                    updated_at?: string
                }
                Update: {
                    category?: string
                    code?: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    name?: string
                    property_id?: string
                    sort_order?: number | null
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "config_option_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                ]
            }
            contact: {
                Row: {
                    code: string
                    created_at: string
                    display_name: string
                    doc_num: string | null
                    doc_type: string | null
                    email: string | null
                    first_name: string
                    id: string
                    is_active: boolean
                    last_name: string | null
                    phone: string | null
                    property_id: string
                    type: string
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    code: string
                    created_at?: string
                    display_name: string
                    doc_num?: string | null
                    doc_type?: string | null
                    email?: string | null
                    first_name: string
                    id?: string
                    is_active?: boolean
                    last_name?: string | null
                    phone?: string | null
                    property_id: string
                    type: string
                    updated_at?: string
                }
                Update: {
                    code?: string
                    created_at?: string
                    display_name?: string
                    doc_num?: string | null
                    doc_type?: string | null
                    email?: string | null
                    first_name?: string
                    id?: string
                    is_active?: boolean
                    last_name?: string | null
                    phone?: string | null
                    property_id?: string
                    type?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "contact_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                ]
            }
            contact_relationship: {
                Row: {
                    contact_id: string
                    created_at: string
                    id: string
                    is_active: boolean
                    property_id: string
                    ref_id: string
                    ref_type: string
                    role: string
                    updated_at: string
                    valid_from: string
                    valid_to: string | null
                }
                ComputedFields: never
                Insert: {
                    contact_id: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    property_id: string
                    ref_id: string
                    ref_type: string
                    role: string
                    updated_at?: string
                    valid_from: string
                    valid_to?: string | null
                }
                Update: {
                    contact_id?: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    property_id?: string
                    ref_id?: string
                    ref_type?: string
                    role?: string
                    updated_at?: string
                    valid_from?: string
                    valid_to?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "contact_relationship_contact_id_fkey"
                        columns: ["contact_id"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "contact_relationship_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                ]
            }
            entry_log: {
                Row: {
                    appr_by: string
                    created_at: string
                    entry_type: string
                    guest_id: string
                    id: string
                    in_at: string
                    note: string | null
                    out_at: string | null
                    pass_id: string | null
                    property_id: string
                    rec_by: string
                    unit_id: string
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    appr_by: string
                    created_at?: string
                    entry_type: string
                    guest_id: string
                    id?: string
                    in_at?: string
                    note?: string | null
                    out_at?: string | null
                    pass_id?: string | null
                    property_id: string
                    rec_by: string
                    unit_id: string
                    updated_at?: string
                }
                Update: {
                    appr_by?: string
                    created_at?: string
                    entry_type?: string
                    guest_id?: string
                    id?: string
                    in_at?: string
                    note?: string | null
                    out_at?: string | null
                    pass_id?: string | null
                    property_id?: string
                    rec_by?: string
                    unit_id?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "entry_log_appr_by_fkey"
                        columns: ["appr_by"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "entry_log_guest_id_fkey"
                        columns: ["guest_id"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "entry_log_pass_id_fkey"
                        columns: ["pass_id"]
                        isOneToOne: false
                        referencedRelation: "guest_pass"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "entry_log_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "entry_log_rec_by_fkey"
                        columns: ["rec_by"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "entry_log_unit_id_fkey"
                        columns: ["unit_id"]
                        isOneToOne: false
                        referencedRelation: "private_unit"
                        referencedColumns: ["id"]
                    },
                ]
            }
            guest_pass: {
                Row: {
                    companions_note: string | null
                    created_at: string
                    guest_id: string
                    id: string
                    max_guests: number
                    pass_type: string
                    property_id: string
                    qr_code: string
                    reg_by: string
                    status: string
                    unit_id: string
                    updated_at: string
                    valid_from: string
                    valid_to: string
                }
                ComputedFields: never
                Insert: {
                    companions_note?: string | null
                    created_at?: string
                    guest_id: string
                    id?: string
                    max_guests?: number
                    pass_type?: string
                    property_id: string
                    qr_code: string
                    reg_by: string
                    status?: string
                    unit_id: string
                    updated_at?: string
                    valid_from: string
                    valid_to: string
                }
                Update: {
                    companions_note?: string | null
                    created_at?: string
                    guest_id?: string
                    id?: string
                    max_guests?: number
                    pass_type?: string
                    property_id?: string
                    qr_code?: string
                    reg_by?: string
                    status?: string
                    unit_id?: string
                    updated_at?: string
                    valid_from?: string
                    valid_to?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "guest_pass_guest_id_fkey"
                        columns: ["guest_id"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "guest_pass_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "guest_pass_reg_by_fkey"
                        columns: ["reg_by"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "guest_pass_unit_id_fkey"
                        columns: ["unit_id"]
                        isOneToOne: false
                        referencedRelation: "private_unit"
                        referencedColumns: ["id"]
                    },
                ]
            }
            location: {
                Row: {
                    code: string
                    created_at: string
                    id: string
                    is_active: boolean
                    name: string
                    parent_id: string | null
                    property_id: string
                    sort_order: number | null
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    code: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    name: string
                    parent_id?: string | null
                    property_id: string
                    sort_order?: number | null
                    updated_at?: string
                }
                Update: {
                    code?: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    name?: string
                    parent_id?: string | null
                    property_id?: string
                    sort_order?: number | null
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "location_parent_id_fkey"
                        columns: ["parent_id"]
                        isOneToOne: false
                        referencedRelation: "location"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "location_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                ]
            }
            platform_admin: {
                Row: {
                    created_at: string
                    id: string
                    is_active: boolean
                    updated_at: string
                    user_id: string
                }
                ComputedFields: never
                Insert: {
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    updated_at?: string
                    user_id: string
                }
                Update: {
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    updated_at?: string
                    user_id?: string
                }
                Relationships: []
            }
            private_unit: {
                Row: {
                    code: string
                    created_at: string
                    id: string
                    is_active: boolean
                    location_id: string | null
                    name: string
                    property_id: string
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    code: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    location_id?: string | null
                    name: string
                    property_id: string
                    updated_at?: string
                }
                Update: {
                    code?: string
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    location_id?: string | null
                    name?: string
                    property_id?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "private_unit_location_id_fkey"
                        columns: ["location_id"]
                        isOneToOne: false
                        referencedRelation: "location"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "private_unit_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                ]
            }
            property: {
                Row: {
                    address: string | null
                    code: string
                    created_at: string
                    id: string
                    image_url: string | null
                    is_active: boolean
                    name: string
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    address?: string | null
                    code: string
                    created_at?: string
                    id?: string
                    image_url?: string | null
                    is_active?: boolean
                    name: string
                    updated_at?: string
                }
                Update: {
                    address?: string | null
                    code?: string
                    created_at?: string
                    id?: string
                    image_url?: string | null
                    is_active?: boolean
                    name?: string
                    updated_at?: string
                }
                Relationships: []
            }
            property_config: {
                Row: {
                    cfg_key: string
                    cfg_type: string
                    cfg_val: string
                    created_at: string
                    description: string | null
                    id: string
                    is_active: boolean
                    property_id: string
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    cfg_key: string
                    cfg_type: string
                    cfg_val: string
                    created_at?: string
                    description?: string | null
                    id?: string
                    is_active?: boolean
                    property_id: string
                    updated_at?: string
                }
                Update: {
                    cfg_key?: string
                    cfg_type?: string
                    cfg_val?: string
                    created_at?: string
                    description?: string | null
                    id?: string
                    is_active?: boolean
                    property_id?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "property_config_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                ]
            }
            request: {
                Row: {
                    affects_unit: boolean
                    area_id: string | null
                    assigned_to: string | null
                    cancel_reason: string | null
                    category: string
                    closed_at: string | null
                    created_at: string
                    created_by: string
                    description: string
                    due_at: string | null
                    id: string
                    is_general: boolean
                    priority: string
                    property_id: string
                    req_type: string
                    status: string
                    subcategory: string | null
                    title: string
                    unit_id: string | null
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    affects_unit?: boolean
                    area_id?: string | null
                    assigned_to?: string | null
                    cancel_reason?: string | null
                    category: string
                    closed_at?: string | null
                    created_at?: string
                    created_by: string
                    description: string
                    due_at?: string | null
                    id?: string
                    is_general?: boolean
                    priority?: string
                    property_id: string
                    req_type: string
                    status?: string
                    subcategory?: string | null
                    title: string
                    unit_id?: string | null
                    updated_at?: string
                }
                Update: {
                    affects_unit?: boolean
                    area_id?: string | null
                    assigned_to?: string | null
                    cancel_reason?: string | null
                    category?: string
                    closed_at?: string | null
                    created_at?: string
                    created_by?: string
                    description?: string
                    due_at?: string | null
                    id?: string
                    is_general?: boolean
                    priority?: string
                    property_id?: string
                    req_type?: string
                    status?: string
                    subcategory?: string | null
                    title?: string
                    unit_id?: string | null
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "request_area_id_fkey"
                        columns: ["area_id"]
                        isOneToOne: false
                        referencedRelation: "common_area"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_assigned_to_fkey"
                        columns: ["assigned_to"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_created_by_fkey"
                        columns: ["created_by"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_unit_id_fkey"
                        columns: ["unit_id"]
                        isOneToOne: false
                        referencedRelation: "private_unit"
                        referencedColumns: ["id"]
                    },
                ]
            }
            request_attachment: {
                Row: {
                    created_at: string
                    id: string
                    property_id: string
                    request_id: string
                    storage_path: string
                    updated_at: string
                    uploaded_by: string
                }
                ComputedFields: never
                Insert: {
                    created_at?: string
                    id?: string
                    property_id: string
                    request_id: string
                    storage_path: string
                    updated_at?: string
                    uploaded_by: string
                }
                Update: {
                    created_at?: string
                    id?: string
                    property_id?: string
                    request_id?: string
                    storage_path?: string
                    updated_at?: string
                    uploaded_by?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "request_attachment_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_attachment_request_id_fkey"
                        columns: ["request_id"]
                        isOneToOne: false
                        referencedRelation: "request"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_attachment_request_id_fkey"
                        columns: ["request_id"]
                        isOneToOne: false
                        referencedRelation: "request_general_summary"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_attachment_uploaded_by_fkey"
                        columns: ["uploaded_by"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                ]
            }
            request_comment: {
                Row: {
                    author_id: string
                    body: string
                    created_at: string
                    id: string
                    is_internal: boolean
                    property_id: string
                    request_id: string
                    updated_at: string
                }
                ComputedFields: never
                Insert: {
                    author_id: string
                    body: string
                    created_at?: string
                    id?: string
                    is_internal?: boolean
                    property_id: string
                    request_id: string
                    updated_at?: string
                }
                Update: {
                    author_id?: string
                    body?: string
                    created_at?: string
                    id?: string
                    is_internal?: boolean
                    property_id?: string
                    request_id?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "request_comment_author_id_fkey"
                        columns: ["author_id"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_comment_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_comment_request_id_fkey"
                        columns: ["request_id"]
                        isOneToOne: false
                        referencedRelation: "request"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_comment_request_id_fkey"
                        columns: ["request_id"]
                        isOneToOne: false
                        referencedRelation: "request_general_summary"
                        referencedColumns: ["id"]
                    },
                ]
            }
            user_role: {
                Row: {
                    contact_id: string
                    created_at: string
                    granted_at: string | null
                    granted_by: string | null
                    id: string
                    property_id: string
                    revoked_at: string | null
                    role: string
                    status: string
                    unit_id: string | null
                    updated_at: string
                    user_id: string | null
                }
                ComputedFields: never
                Insert: {
                    contact_id: string
                    created_at?: string
                    granted_at?: string | null
                    granted_by?: string | null
                    id?: string
                    property_id: string
                    revoked_at?: string | null
                    role: string
                    status?: string
                    unit_id?: string | null
                    updated_at?: string
                    user_id?: string | null
                }
                Update: {
                    contact_id?: string
                    created_at?: string
                    granted_at?: string | null
                    granted_by?: string | null
                    id?: string
                    property_id?: string
                    revoked_at?: string | null
                    role?: string
                    status?: string
                    unit_id?: string | null
                    updated_at?: string
                    user_id?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "user_role_contact_id_fkey"
                        columns: ["contact_id"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "user_role_granted_by_fkey"
                        columns: ["granted_by"]
                        isOneToOne: false
                        referencedRelation: "contact"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "user_role_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "user_role_unit_id_fkey"
                        columns: ["unit_id"]
                        isOneToOne: false
                        referencedRelation: "private_unit"
                        referencedColumns: ["id"]
                    },
                ]
            }
        }
        Views: {
            request_general_summary: {
                Row: {
                    area_id: string | null
                    category: string | null
                    created_at: string | null
                    due_at: string | null
                    id: string | null
                    property_id: string | null
                    req_type: string | null
                    status: string | null
                    subcategory: string | null
                    title: string | null
                }
                ComputedFields: never
                Insert: {
                    area_id?: string | null
                    category?: string | null
                    created_at?: string | null
                    due_at?: string | null
                    id?: string | null
                    property_id?: string | null
                    req_type?: string | null
                    status?: string | null
                    subcategory?: string | null
                    title?: string | null
                }
                Update: {
                    area_id?: string | null
                    category?: string | null
                    created_at?: string | null
                    due_at?: string | null
                    id?: string | null
                    property_id?: string | null
                    req_type?: string | null
                    status?: string | null
                    subcategory?: string | null
                    title?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "request_area_id_fkey"
                        columns: ["area_id"]
                        isOneToOne: false
                        referencedRelation: "common_area"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "request_property_id_fkey"
                        columns: ["property_id"]
                        isOneToOne: false
                        referencedRelation: "property"
                        referencedColumns: ["id"]
                    },
                ]
            }
        }
        Functions: {
            current_contact_id: { Args: { p_property_id: string }; Returns: string }
            has_property_role: {
                Args: { p_property_id: string; p_roles: string[] }
                Returns: boolean
            }
            has_unit_role: {
                Args: { p_property_id: string; p_roles: string[]; p_unit_id: string }
                Returns: boolean
            }
            is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
            is_unit_rented: {
                Args: { p_property_id: string; p_unit_id: string }
                Returns: boolean
            }
        }
        Enums: {
            [_ in never]: never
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
    graphql_public: {
        Enums: {},
    },
    public: {
        Enums: {},
    },
} as const
