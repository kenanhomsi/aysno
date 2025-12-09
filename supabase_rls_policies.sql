-- RLS Policies for Supabase
-- Run these in your Supabase SQL Editor

-- Enable RLS on all tables (if not already enabled)
ALTER TABLE public.company ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_type ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_stage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_user ENABLE ROW LEVEL SECURITY;

-- ============================================
-- COMPANY POLICIES
-- ============================================

-- Users can only read companies they own
CREATE POLICY "Users can read their own companies"
ON public.company
FOR SELECT
TO authenticated
USING (owner_id = auth.uid() OR owner_id IS NULL);

-- All authenticated users can insert companies
CREATE POLICY "Authenticated users can insert companies"
ON public.company
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Users can only update companies they own
CREATE POLICY "Users can update their own companies"
ON public.company
FOR UPDATE
TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

-- Users can only delete companies they own
CREATE POLICY "Users can delete their own companies"
ON public.company
FOR DELETE
TO authenticated
USING (owner_id = auth.uid());

-- ============================================
-- CONTACT POLICIES
-- ============================================

-- Users can only read contacts they own
CREATE POLICY "Users can read their own contacts"
ON public.contact
FOR SELECT
TO authenticated
USING (owner_id = auth.uid() OR owner_id IS NULL);

-- All authenticated users can insert contacts
CREATE POLICY "Authenticated users can insert contacts"
ON public.contact
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Users can only update contacts they own
CREATE POLICY "Users can update their own contacts"
ON public.contact
FOR UPDATE
TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

-- Users can only delete contacts they own
CREATE POLICY "Users can delete their own contacts"
ON public.contact
FOR DELETE
TO authenticated
USING (owner_id = auth.uid());

-- ============================================
-- OPPORTUNITY POLICIES
-- ============================================

-- Users can only read opportunities they own
CREATE POLICY "Users can read their own opportunities"
ON public.opportunity
FOR SELECT
TO authenticated
USING (owner_id = auth.uid() OR owner_id IS NULL);

-- All authenticated users can insert opportunities
CREATE POLICY "Authenticated users can insert opportunities"
ON public.opportunity
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Users can only update opportunities they own
CREATE POLICY "Users can update their own opportunities"
ON public.opportunity
FOR UPDATE
TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

-- Users can only delete opportunities they own
CREATE POLICY "Users can delete their own opportunities"
ON public.opportunity
FOR DELETE
TO authenticated
USING (owner_id = auth.uid());

-- ============================================
-- QUOTE POLICIES
-- ============================================

-- Users can only read quotes they created
CREATE POLICY "Users can read their own quotes"
ON public.quote
FOR SELECT
TO authenticated
USING (created_by = auth.uid() OR created_by IS NULL);

-- All authenticated users can insert quotes
CREATE POLICY "Authenticated users can insert quotes"
ON public.quote
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Users can only update quotes they created
CREATE POLICY "Users can update their own quotes"
ON public.quote
FOR UPDATE
TO authenticated
USING (created_by = auth.uid())
WITH CHECK (created_by = auth.uid());

-- Users can only delete quotes they created
CREATE POLICY "Users can delete their own quotes"
ON public.quote
FOR DELETE
TO authenticated
USING (created_by = auth.uid());

-- ============================================
-- QUOTE_ITEM POLICIES
-- ============================================

-- Users can read quote items for quotes they own
CREATE POLICY "Users can read quote items for their quotes"
ON public.quote_item
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.quote
    WHERE quote.id = quote_item.quote_id
    AND (quote.created_by = auth.uid() OR quote.created_by IS NULL)
  )
);

-- All authenticated users can insert quote items
CREATE POLICY "Authenticated users can insert quote items"
ON public.quote_item
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Users can update quote items for quotes they own
CREATE POLICY "Users can update quote items for their quotes"
ON public.quote_item
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.quote
    WHERE quote.id = quote_item.quote_id
    AND quote.created_by = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.quote
    WHERE quote.id = quote_item.quote_id
    AND quote.created_by = auth.uid()
  )
);

-- Users can delete quote items for quotes they own
CREATE POLICY "Users can delete quote items for their quotes"
ON public.quote_item
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.quote
    WHERE quote.id = quote_item.quote_id
    AND quote.created_by = auth.uid()
  )
);

-- ============================================
-- ACTIVITY POLICIES
-- ============================================

-- Users can read activities they created or are assigned to
CREATE POLICY "Users can read their own activities"
ON public.activity
FOR SELECT
TO authenticated
USING (
  created_by = auth.uid() 
  OR assigned_to = auth.uid()
  OR created_by IS NULL
  OR assigned_to IS NULL
);

-- All authenticated users can insert activities
CREATE POLICY "Authenticated users can insert activities"
ON public.activity
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Users can update activities they created or are assigned to
CREATE POLICY "Users can update their own activities"
ON public.activity
FOR UPDATE
TO authenticated
USING (
  created_by = auth.uid() 
  OR assigned_to = auth.uid()
)
WITH CHECK (
  created_by = auth.uid() 
  OR assigned_to = auth.uid()
);

-- Users can delete activities they created
CREATE POLICY "Users can delete activities they created"
ON public.activity
FOR DELETE
TO authenticated
USING (created_by = auth.uid());

-- ============================================
-- PRODUCT POLICIES
-- ============================================

-- All authenticated users can read active products (products are shared)
CREATE POLICY "Authenticated users can read products"
ON public.product
FOR SELECT
TO authenticated
USING (is_active = true);

-- All authenticated users can insert products
CREATE POLICY "Authenticated users can insert products"
ON public.product
FOR INSERT
TO authenticated
WITH CHECK (true);

-- All authenticated users can update products (products are shared)
CREATE POLICY "Authenticated users can update products"
ON public.product
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- All authenticated users can delete products (soft delete by setting is_active = false)
CREATE POLICY "Authenticated users can delete products"
ON public.product
FOR DELETE
TO authenticated
USING (true);

-- ============================================
-- LOOKUP TABLES (Read-only for authenticated users)
-- ============================================

-- Activity Type (read-only)
CREATE POLICY "Authenticated users can read activity types"
ON public.activity_type
FOR SELECT
TO authenticated
USING (true);

-- Opportunity Stage (read-only)
CREATE POLICY "Authenticated users can read opportunity stages"
ON public.opportunity_stage
FOR SELECT
TO authenticated
USING (true);

-- Product Category (read-only)
CREATE POLICY "Authenticated users can read product categories"
ON public.product_category
FOR SELECT
TO authenticated
USING (true);

-- ============================================
-- APP_USER POLICIES
-- ============================================

-- Users can read their own profile
CREATE POLICY "Users can read their own profile"
ON public.app_user
FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- Users can insert their own profile (for signup)
CREATE POLICY "Users can insert their own profile"
ON public.app_user
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update their own profile"
ON public.app_user
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- ============================================
-- ATTACHMENT POLICIES
-- ============================================

-- Users can read attachments they uploaded
CREATE POLICY "Users can read their own attachments"
ON public.attachment
FOR SELECT
TO authenticated
USING (uploaded_by = auth.uid() OR uploaded_by IS NULL);

-- All authenticated users can insert attachments
CREATE POLICY "Authenticated users can insert attachments"
ON public.attachment
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Users can update attachments they uploaded
CREATE POLICY "Users can update their own attachments"
ON public.attachment
FOR UPDATE
TO authenticated
USING (uploaded_by = auth.uid())
WITH CHECK (uploaded_by = auth.uid());

-- Users can delete attachments they uploaded
CREATE POLICY "Users can delete their own attachments"
ON public.attachment
FOR DELETE
TO authenticated
USING (uploaded_by = auth.uid());

