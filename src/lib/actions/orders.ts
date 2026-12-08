'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/actions/auth'
import {
  sendOrderStatusEmailSafe,
  sendPaymentConfirmedEmailSafe,
} from '@/lib/email/notifications'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { parseWaveTransactionReference, waveConfirmationError } from '@/lib/payments/manual-wave'

function isMissingCancelRpcError(message?: string) {
  return Boolean(message && (
    message.includes('cancel_order_with_stock_restore') ||
    message.includes('schema cache') ||
    message.includes('function') && message.includes('not find')
  ))
}

function isMissingDeleteRpcError(message?: string) {
  return Boolean(message && (
    message.includes('delete_order_with_stock_restore') ||
    message.includes('schema cache') ||
    message.includes('function') && message.includes('not find')
  ))
}

function revalidateOrderPaths(orderId: string) {
  revalidatePath('/admin/commandes')
  revalidatePath(`/admin/commandes/${orderId}`)
}

export async function confirmManualWavePayment(orderId: string, formData: FormData): Promise<void> {
  const admin = await requireAdmin()
  const adminClient = createAdminClient()
  const providerTransactionId = parseWaveTransactionReference(formData.get('provider_transaction_id'))
  if (!providerTransactionId) redirect(`/admin/commandes/${orderId}?error=wave-reference-required`)

  const { error } = await adminClient.rpc('confirm_manual_wave_payment', {
    p_order_id: orderId,
    p_admin_id: admin.id,
    p_provider_transaction_id: providerTransactionId,
  })

  if (error) redirect(`/admin/commandes/${orderId}?error=${waveConfirmationError(error)}`)

  after(() => sendPaymentConfirmedEmailSafe(orderId).catch(() => console.warn('[orders] payment notification unavailable')))
  revalidateOrderPaths(orderId)
  redirect(`/admin/commandes/${orderId}?success=payment-confirmed`)
}

export async function markOrderAsShipped(orderId: string): Promise<void> {
  await requireAdmin()

  const adminClient = createAdminClient()
  const { data: order, error: readError } = await adminClient
    .from('orders')
    .select('id, order_status, payment_status')
    .eq('id', orderId)
    .single()

  if (readError || !order) redirect(`/admin/commandes/${orderId}?error=order-not-found`)

  if (order.payment_status !== 'paid') {
    redirect(`/admin/commandes/${orderId}?error=payment-required`)
  }

  if (!['pending', 'confirmed'].includes(order.order_status)) {
    redirect(`/admin/commandes/${orderId}?error=invalid-transition`)
  }

  const { data: updated, error } = await adminClient
    .from('orders')
    .update({ order_status: 'shipped' })
    .eq('id', orderId)
    .eq('order_status', order.order_status)
    .eq('payment_status', 'paid')
    .select('id')
    .maybeSingle()

  if (error) redirect(`/admin/commandes/${orderId}?error=status-update-failed`)

  if (!updated) redirect(`/admin/commandes/${orderId}?error=invalid-transition`)
  after(() => sendOrderStatusEmailSafe(orderId, 'shipped').catch(() => console.warn('[orders] status notification unavailable')))
  revalidateOrderPaths(orderId)
  redirect(`/admin/commandes/${orderId}?success=shipped`)
}

export async function markOrderAsDelivered(orderId: string): Promise<void> {
  await requireAdmin()

  const adminClient = createAdminClient()
  const { data: order, error: readError } = await adminClient
    .from('orders')
    .select('id, order_status, payment_status')
    .eq('id', orderId)
    .single()

  if (readError || !order) redirect(`/admin/commandes/${orderId}?error=order-not-found`)

  if (order.payment_status !== 'paid') redirect(`/admin/commandes/${orderId}?error=payment-required`)

  if (order.order_status !== 'shipped') {
    redirect(`/admin/commandes/${orderId}?error=invalid-transition`)
  }

  const { data: updated, error } = await adminClient
    .from('orders')
    .update({ order_status: 'delivered' })
    .eq('id', orderId)
    .eq('order_status', 'shipped')
    .eq('payment_status', 'paid')
    .select('id')
    .maybeSingle()

  if (error) redirect(`/admin/commandes/${orderId}?error=status-update-failed`)

  if (!updated) redirect(`/admin/commandes/${orderId}?error=invalid-transition`)
  after(() => sendOrderStatusEmailSafe(orderId, 'delivered').catch(() => console.warn('[orders] status notification unavailable')))
  revalidateOrderPaths(orderId)
  redirect(`/admin/commandes/${orderId}?success=delivered`)
}

export async function cancelOrder(orderId: string): Promise<void> {
  const admin = await requireAdmin()
  const adminClient = createAdminClient()

  const { data: currentOrder } = await adminClient
    .from('orders')
    .select('id, order_status')
    .eq('id', orderId)
    .single()

  if (currentOrder?.order_status === 'cancelled') {
    revalidateOrderPaths(orderId)
    redirect(`/admin/commandes/${orderId}?success=cancelled`)
  }

  const { error } = await adminClient.rpc('cancel_order_with_stock_restore', {
    p_order_id: orderId,
    p_admin_id: admin.id,
  })

  if (error) {
    if (isMissingCancelRpcError(error.message)) {
      redirect(`/admin/commandes/${orderId}?error=cancel-rpc-missing`)
    }

    if (error.message.includes('delivered_order_cannot_be_cancelled')) {
      redirect(`/admin/commandes/${orderId}?error=delivered-cancel-refused`)
    }

    redirect(`/admin/commandes/${orderId}?error=cancel-failed`)
  }

  after(() => sendOrderStatusEmailSafe(orderId, 'cancelled').catch(() => console.warn('[orders] status notification unavailable')))
  revalidateOrderPaths(orderId)
  redirect(`/admin/commandes/${orderId}?success=cancelled`)
}

export async function deleteOrder(orderId: string): Promise<void> {
  const admin = await requireAdmin()
  const adminClient = createAdminClient()

  const { data: order, error: readError } = await adminClient
    .from('orders')
    .select('id')
    .eq('id', orderId)
    .single()

  if (readError || !order) redirect('/admin/commandes?error=order-not-found')

  const { error } = await adminClient.rpc('delete_order_with_stock_restore', {
    p_order_id: orderId,
    p_admin_id: admin.id,
  })

  if (error) {
    if (isMissingDeleteRpcError(error.message)) {
      redirect(`/admin/commandes/${orderId}?error=delete-rpc-missing`)
    }

    redirect(`/admin/commandes/${orderId}?error=delete-failed`)
  }

  revalidatePath('/admin/commandes')
  redirect('/admin/commandes?success=deleted')
}
