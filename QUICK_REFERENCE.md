# File Management Quick Reference

## At a Glance

### Three File Systems

| System | Component | Location | Access | Purpose |
|--------|-----------|----------|--------|---------|
| **User Files** | `FileManager` | User Dashboard | Users: Full CRUD<br>Admins: Read Only | Customer artwork upload & organization |
| **Customer Files Viewer** | `AdminUserFilesViewer` | Admin Dashboard → Customer Files | Admins: Read Only | View customer artwork for orders |
| **Admin Resources** | `AdminFiles` | Admin Dashboard → Admin Resources | Admins: Full CRUD | Company resources & file sharing |

---

## Quick Commands

### User Operations (FileManager)
```tsx
// Users can:
✅ Create folders
✅ Upload files
✅ Rename files/folders
✅ Delete files/folders (with password)
✅ Preview and download their files
✅ Search and filter
```

### Admin Operations (AdminUserFilesViewer)
```tsx
// Admins can:
👁️ View all customer files
👁️ Filter by customer
👁️ Search all files
⬇️ Download customer files
❌ Cannot create/edit/delete customer files
```

### Admin Resource Operations (AdminFiles)
```tsx
// Admins can:
✅ Upload company resources
✅ Delete admin files
✅ Toggle public/private
✅ Generate URLs
✅ Categorize files
```

---

## Database Tables

| Table | Purpose | User Access | Admin Access |
|-------|---------|-------------|--------------|
| `user_folders` | User folder structure | Full CRUD (own only) | Read Only (all) |
| `saved_files` | User uploaded files | Full CRUD (own only) | Read Only (all) |
| `admin_files` | Admin resources | Read (public only) | Full CRUD |

---

## Storage Buckets

| Bucket | Purpose | User Access | Admin Access |
|--------|---------|-------------|--------------|
| `artwork-files` | Customer artwork | Full CRUD (own) | Read Only (all) |
| `admin-files` | Admin resources | Read (public) | Full CRUD |
| `order-files` | Order files | Per order policies | Per order policies |

---

## Key Files Modified

### New Files Created
- `src/components/Admin/AdminUserFilesViewer.tsx` - Customer file viewer for admins
- `FILE_MANAGEMENT_ARCHITECTURE.md` - Complete documentation
- `QUICK_REFERENCE.md` - This file

### Files Modified
- `src/components/Admin/AdminDashboard.tsx` - Added Customer Files tab
- `src/components/FileManager/FileManager.tsx` - Added documentation
- `src/components/Admin/AdminFiles.tsx` - Added documentation & renamed tab

### Migration Required
- Database migration for admin read-only policies (to be applied)

---

## Admin Dashboard Tabs

```
Orders | Customers | Shipping Options | Customer Files | Admin Resources
  ↑         ↑              ↑                    ↑                  ↑
Orders  Customer     Delivery          View customer        Admin file
 mgmt   history       options          artwork files         sharing
```

---

## Important Notes

⚠️ **Admin Customer File Access**: Admins can view and download ALL customer files but CANNOT modify them.

⚠️ **Separation**: Customer Files and Admin Resources are completely separate systems.

⚠️ **Security**: RLS policies enforce all access controls at the database level.

✅ **User Control**: Users maintain full control over their file organization.

✅ **No Breaking Changes**: All existing functionality preserved.

---

## Common Use Cases

### User Uploads Artwork
1. User navigates to Order Form
2. FileManager component loads
3. User creates folders (optional)
4. User uploads artwork files
5. Files stored in `artwork-files` bucket
6. Metadata saved to `saved_files` table

### Admin Views Customer Files
1. Admin opens Admin Dashboard
2. Navigates to "Customer Files" tab
3. AdminUserFilesViewer displays all customer files
4. Admin can filter by customer
5. Admin can preview and download files
6. Admin CANNOT delete or modify files

### Admin Uploads Company Logo
1. Admin opens Admin Dashboard
2. Navigates to "Admin Resources" tab
3. AdminFiles component loads
4. Admin uploads logo file
5. Sets category and description
6. Toggles public access ON
7. Copies public URL for use in emails/website

---

## File Preview Support

### Supported Formats
- **Images**: JPG, PNG, GIF, WEBP, SVG (full preview)
- **PDF**: Download prompt (security restriction)
- **Other**: Download prompt

### Preview Features
- Zoom controls (images only)
- Full screen view
- Download option
- File metadata display

---

## Search & Filter

### User File Search (FileManager)
- Search by file name
- Search by original file name
- Filter by current folder
- Grid/List view toggle

### Admin Customer File Search (AdminUserFilesViewer)
- Search by file name
- Search by customer name
- Search by company name
- Filter by specific customer
- Grouped by customer display

### Admin Resources Search (AdminFiles)
- Search by file name
- Search by description
- Filter by category
- Filter by public/private

---

## Need Help?

See `FILE_MANAGEMENT_ARCHITECTURE.md` for complete documentation including:
- Detailed architecture explanation
- Database schema details
- RLS policy examples
- Component usage examples
- Troubleshooting guide
- Future enhancement ideas
