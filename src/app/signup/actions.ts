'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'

export async function signup(formData: FormData) {
    const supabase = await createClient()

    const email = formData.get('email') as string
    const password = formData.get('password') as string

    if (!email || !password) {
        redirect('/signup?error=Email and password are required')
    }

    if (password.length < 6) {
        redirect('/signup?error=Password must be at least 6 characters')
    }

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
    })

    if (error) {
        // Provide more specific error messages
        let errorMessage = 'Could not create account'
        if (error.message.includes('already registered')) {
            errorMessage = 'An account with this email already exists'
        } else if (error.message.includes('invalid email')) {
            errorMessage = 'Please enter a valid email address'
        } else if (error.message.includes('password')) {
            errorMessage = 'Password does not meet requirements'
        } else {
            errorMessage = error.message || 'Could not create account'
        }
        redirect(`/signup?error=${encodeURIComponent(errorMessage)}`)
    }

    // Check if email confirmation is required
    if (data.user && !data.session) {
        // Email confirmation required
        redirect('/signup?success=Account created! Please check your email to confirm your account.')
    }

    // User is automatically signed in
    revalidatePath('/', 'layout')
    redirect('/')
}

