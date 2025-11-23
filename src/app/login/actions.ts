'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase-server'

export async function login(formData: FormData) {
    const supabase = await createClient()

    const email = formData.get('email') as string
    const password = formData.get('password') as string

    if (!email || !password) {
        redirect('/login?error=' + encodeURIComponent('Email and password are required'))
    }

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        // Provide more specific error messages
        let errorMessage = 'Could not sign in'
        if (error.message.includes('Invalid login credentials')) {
            errorMessage = 'Invalid email or password'
        } else if (error.message.includes('Email not confirmed')) {
            errorMessage = 'Please check your email and confirm your account'
        } else if (error.message.includes('too many requests')) {
            errorMessage = 'Too many login attempts. Please try again later'
        } else {
            errorMessage = error.message || 'Could not sign in'
        }
        redirect('/login?error=' + encodeURIComponent(errorMessage))
    }

    revalidatePath('/', 'layout')
    redirect('/')
}
