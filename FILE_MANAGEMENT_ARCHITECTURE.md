# File Management System Architecture

## Overview

The file management system has been restructured with clear separation between user and admin functionality. There are now **three distinct file systems** that serve different purposes.

---

## File System Components

### 1. User File Management (User Side Only)
**Component:** `FileManager` (`src/components/FileManager/FileManager.tsx`)
**Location:** Used in user-facing pages (OrderForm, etc.)
**Database Tables:** `user_folders`, `saved_files`
**Storage Bucket:** `artwork-files`

**Features:**
- ✅ Full folder creation and management
- ✅ Upload files to user-selected folders
- ✅ Rename and delete files/folders
- ✅ Hierarchical folder structure
- ✅ File preview and download
- ✅ Search and filter capabilities
- ✅ Password-protected folder deletion

**Access Control:**
- Users can ONLY access their own files and folders
- RLS policies enforce user isolation
- Each user has complete control over their file organization

---

### 2. Admin Customer Files Viewer (Admin Side - Read Only)
**Component:** `AdminUserFilesViewer` (`src/components/Admin/AdminUserFilesViewer.tsx`)
**Location:** Admin Dashboard → "Customer Files" tab
**Database Tables:** `saved_files` (read-only), `user_folders` (read-only)
**Storage Bucket:** `artwork-files` (read-only access)

**Features:**
- 👁️ View all customer artwork files across the system
- 👁️ Filter files by customer/user
- 👁️ Search across all customer files
- 👁️ Preview files (images, PDFs, etc.)
- ⬇️ Download customer files for order fulfillment
- 📊 View file metadata (owner, upload date, size, folder path)
- 📁 Files organized by customer

**Access Control:**
- Admins have SELECT-only access to all user files
- NO create, update, or delete permissions
- Cannot modify user folder structure
- Strictly read-only for customer data

**Purpose:**
This component allows admins to access customer artwork files for order fulfillment without having the ability to modify or organize customer data.

---

### 3. Admin Resource Management (Admin Side Only)
**Component:** `AdminFiles` (`src/components/Admin/AdminFiles.tsx`)
**Location:** Admin Dashboard → "Admin Resources" tab
**Database Table:** `admin_files`
**Storage Bucket:** `admin-files`

**Features:**
- ✅ Upload company resources, logos, templates, documents
- ✅ Full CRUD operations on admin files
- ✅ Toggle public/private access for each file
- ✅ Generate public and signed URLs
- ✅ Categorize files for organization
- ✅ Add descriptions to files
- ✅ Search and filter by category

**Access Control:**
- Only admins can upload, modify, or delete files
- Admins can mark files as public or private
- Non-admin users can view public admin files only
- Private files require signed URLs (time-limited)

**Purpose:**
This is for admin-to-admin file sharing and storing company resources. It's completely separate from customer artwork files.

---

## Database Schema

### User Files System
```sql
-- User folder hierarchy
CREATE TABLE user_folders (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES profiles(id),
  name text NOT NULL,
  path text NOT NULL,
  parent_id uuid REFERENCES user_folders(id),
  created_at timestamptz,
  updated_at timestamptz
);

-- User uploaded files
CREATE TABLE saved_files (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES profiles(id),
  folder_id uuid REFERENCES user_folders(id),
  name text NOT NULL,
  original_name text NOT NULL,
  file_path text NOT NULL,
  file_url text NOT NULL,
  file_size bigint,
  file_type text,
  folder_path text,
  thumbnail_url text,
  created_at timestamptz,
  updated_at timestamptz
);
```

### Admin Resources System
```sql
-- Admin shared resources
CREATE TABLE admin_files (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  file_name text NOT NULL,
  file_path text UNIQUE NOT NULL,
  file_size bigint NOT NULL,
  mime_type text NOT NULL,
  is_public boolean DEFAULT false,
  description text,
  category text,
  created_at timestamptz,
  updated_at timestamptz
);
```

---

## Storage Buckets

### 1. `artwork-files`
- **Purpose:** Customer uploaded artwork files
- **User Access:** Full CRUD for own files
- **Admin Access:** Read-only (SELECT) for all files
- **Public:** Yes (with RLS enforcing access control)

### 2. `admin-files`
- **Purpose:** Admin resources and company files
- **Admin Access:** Full CRUD
- **User Access:** Read-only for public files
- **Public:** Yes (but RLS controls visibility)

### 3. `order-files`
- **Purpose:** Order-related files (existing system)
- **Access:** Maintained by existing policies

---

## Row Level Security (RLS) Policies

### User Files (saved_files, user_folders)
```sql
-- Users can manage their own files/folders
CREATE POLICY "Users can manage their own folders"
  ON user_folders FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can manage their own files"
  ON saved_files FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Admins can VIEW all user files (read-only)
CREATE POLICY "Admins can view all user folders"
  ON user_folders FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can view all user files"
  ON saved_files FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );
```

### Admin Files (admin_files)
```sql
-- Admins can manage admin files
CREATE POLICY "Admins can read all admin files"
  ON admin_files FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can insert admin files"
  ON admin_files FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Users can view public admin files
CREATE POLICY "Non-admins can read public admin files"
  ON admin_files FOR SELECT
  USING (is_public = true);
```

---

## Component Usage

### For Users (Order Form)
```tsx
import FileManager from '../FileManager/FileManager';

// In OrderForm or user-facing pages
<FileManager
  onFileSelect={handleFileSelect}
  multiSelect={true}
  showUploader={true}
/>
```

### For Admins (Dashboard)
```tsx
import AdminUserFilesViewer from './AdminUserFilesViewer';
import AdminFiles from './AdminFiles';

// In Admin Dashboard
<Tabs>
  <Tab name="Customer Files">
    <AdminUserFilesViewer />
  </Tab>
  <Tab name="Admin Resources">
    <AdminFiles />
  </Tab>
</Tabs>
```

---

## Key Benefits

### 1. Clear Separation of Concerns
- User file management is isolated from admin operations
- Admin customer file viewing is read-only, preventing accidental modifications
- Admin resources are separate from customer data

### 2. Security
- RLS policies enforce strict access control
- Admins cannot modify customer files, only view/download
- Users cannot access other users' files
- Admin resources can be public or private

### 3. User Experience
- Users have full control over their file organization
- Admins can easily find and download customer files for orders
- Clear naming prevents confusion (Customer Files vs Admin Resources)

### 4. Scalability
- Each system can be optimized independently
- Database queries are efficient with proper indexing
- File organization doesn't conflict between systems

---

## Migration Notes

### Database Migration Required
A new migration should be applied to add admin read-only policies:
- File: `supabase/migrations/add_admin_user_files_viewer_policies.sql`
- This adds SELECT policies for admins on user_folders and saved_files tables

### No Breaking Changes
- Existing user file management functionality remains unchanged
- Admin files system (admin_files table) continues to work as before
- All existing files and folders are preserved

---

## Testing Checklist

- [ ] Users can create folders and upload files
- [ ] Users can only see their own files
- [ ] Admins can view all customer files in Admin Dashboard
- [ ] Admins cannot delete or modify customer files
- [ ] Admin file preview and download works correctly
- [ ] Search and filter functions work in both systems
- [ ] Admin resources can be uploaded and categorized
- [ ] Public/private toggle works for admin resources
- [ ] RLS policies prevent unauthorized access

---

## Future Enhancements

### Potential Features
1. **Bulk Download**: Allow admins to download multiple customer files at once
2. **File Tagging**: Add ability for admins to tag customer files for easier organization
3. **Activity Logging**: Track when admins access customer files for audit purposes
4. **File Versioning**: Keep history of file uploads and changes
5. **Storage Analytics**: Show storage usage per customer
6. **File Compression**: Automatically compress large files to save storage

### Performance Optimizations
1. **Pagination**: Add pagination for large file lists
2. **Lazy Loading**: Load file previews on demand
3. **Caching**: Cache frequently accessed file lists
4. **CDN Integration**: Serve files through CDN for faster delivery

---

## Troubleshooting

### Issue: Admin cannot see customer files
**Solution:** Check that the admin user has `is_admin = true` in the profiles table and that the RLS policies have been applied.

### Issue: User cannot upload files
**Solution:** Verify that the `artwork-files` storage bucket exists and has the correct RLS policies. Check user authentication status.

### Issue: File preview not working
**Solution:** Ensure file URLs are accessible and the file type is supported by the preview component. Check CORS settings on storage bucket.

---

## Summary

The file management system now has three clear components:

1. **FileManager** - User-side full file management
2. **AdminUserFilesViewer** - Admin read-only access to customer files
3. **AdminFiles** - Admin resource management (separate from customer files)

This architecture ensures data security, prevents accidental modifications, and provides clarity about the purpose of each file system component.
