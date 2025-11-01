# DTF Transfer Portal

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/YOUR_GITHUB_USERNAME/YOUR_REPO_NAME)

A professional DTF (Direct-to-Film) transfer ordering system built with React, TypeScript, and Supabase.

## 🚀 Features

- **Order Management**: Create, edit, and track DTF transfer orders
- **File Management**: Upload artwork files with folder organization
- **Address Management**: Save and manage delivery addresses
- **Payment Integration**: Stripe checkout for secure payments
- **Admin Dashboard**: Complete order management and production workflow
- **Invoice Generation**: Automated PDF invoice and packing sheet generation

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (Database, Auth, Storage)
- **Payments**: Stripe
- **PDF Generation**: jsPDF
- **Icons**: Lucide React
- **Build Tool**: Vite

## 📦 Quick Start

### Option 1: StackBlitz (Instant Setup)
Click the "Open in StackBlitz" badge above to instantly run the project in your browser.

### Option 2: Local Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd dtf-portal
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Configure your `.env` file with:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

5. Start the development server:
```bash
npm run dev
```

## 🗄 Database Setup

The project uses Supabase with the following main tables:
- `profiles` - User profiles and company information
- `orders` - Order records with status tracking
- `order_items` - Individual items within orders
- `saved_addresses` - Customer delivery addresses
- `user_folders` - File organization system
- `saved_files` - Uploaded artwork files

## 🔧 Configuration

### Supabase Setup
1. Create a new Supabase project
2. Run the migrations in the `supabase/migrations` folder
3. Set up Row Level Security (RLS) policies
4. Configure authentication settings

### Stripe Setup
1. Create a Stripe account
2. Set up your products in the Stripe dashboard
3. Configure webhook endpoints for payment processing
4. Update the `stripe-config.ts` file with your product IDs

## 📱 Usage

### For Customers:
1. **Sign up/Sign in** with email and password
2. **Create orders** by uploading artwork files
3. **Select products** and specify quantities
4. **Add delivery addresses** and billing information
5. **Complete payment** through Stripe checkout
6. **Track orders** in the order history

### For Admins:
1. **Access admin dashboard** with admin privileges
2. **Manage orders** and update statuses
3. **Assign printers** to specific order items
4. **Generate invoices** and packing sheets
5. **Track payments** and order fulfillment

## 🚀 Deployment

The project can be deployed to various platforms:

### Netlify (Recommended)
1. Connect your GitHub repository to Netlify
2. Set environment variables in Netlify dashboard
3. Deploy automatically on push to main branch

### Vercel
1. Import project from GitHub
2. Configure environment variables
3. Deploy with automatic CI/CD

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🏢 Company Information

**Mega Merch Branding Ltd**
- Address: Units 9-10 Space Business Centre, Olympus Park, Quedgeley, Gloucester, GL2 4AL
- Email: hello@megamerchbranding.co.uk
- Phone: 07592 959718 / 01452 238424
- VAT: 481 799 338
- Company Number: 06976971

## 🆘 Support

For support and questions, please contact:
- Email: hello@megamerchbranding.co.uk
- Phone: 07592 959718