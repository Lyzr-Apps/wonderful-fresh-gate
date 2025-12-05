'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, Mail, CheckCircle, Loader2, X, Edit2, RotateCcw, Send } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

const TONE_OPTIONS = [
  { value: 'Professional', label: 'Professional' },
  { value: 'Friendly', label: 'Friendly' },
  { value: 'Formal', label: 'Formal' },
  { value: 'Casual', label: 'Casual' },
  { value: 'Urgent', label: 'Urgent' }
]

interface EmailDraft {
  subject: string
  body: string
  tone: string
  wordCount: number
}

interface FormState {
  recipients: string[]
  recipientInput: string
  context: string
  selectedTone: string
}

export default function HomePage() {
  const [formState, setFormState] = useState<FormState>({
    recipients: [],
    recipientInput: '',
    context: '',
    selectedTone: 'Professional'
  })

  const [draft, setDraft] = useState<EmailDraft | null>(null)
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editedDraft, setEditedDraft] = useState<EmailDraft | null>(null)

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return re.test(email.trim())
  }

  const handleAddRecipient = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && formState.recipientInput.trim()) {
      e.preventDefault()
      const email = formState.recipientInput.trim()

      if (!validateEmail(email)) {
        setError('Please enter a valid email address')
        return
      }

      if (formState.recipients.includes(email)) {
        setError('This email is already added')
        return
      }

      setFormState(prev => ({
        ...prev,
        recipients: [...prev.recipients, email],
        recipientInput: ''
      }))
      setError(null)
    }
  }

  const handleRemoveRecipient = (email: string) => {
    setFormState(prev => ({
      ...prev,
      recipients: prev.recipients.filter(r => r !== email)
    }))
  }

  const handleDraftEmail = async () => {
    setError(null)
    setSuccess(null)

    if (formState.recipients.length === 0) {
      setError('Please add at least one recipient')
      return
    }

    if (!formState.context.trim() || formState.context.trim().length < 10) {
      setError('Please provide context for the email (at least 10 characters)')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Draft a ${formState.selectedTone.toLowerCase()} email with the following details:
Recipients: ${formState.recipients.join(', ')}
Context: ${formState.context}
Tone: ${formState.selectedTone}

Please return the draft in JSON format with fields: subject, body, tone, wordCount`,
          agent_id: '6932aa721f3e985c1e35bee9'
        })
      })

      const data = await response.json()

      if (data.success && data.response) {
        let parsedDraft: EmailDraft

        if (typeof data.response === 'string') {
          try {
            parsedDraft = JSON.parse(data.response)
          } catch {
            parsedDraft = JSON.parse(data.raw_response || '{}')
          }
        } else {
          parsedDraft = data.response as EmailDraft
        }

        if (parsedDraft.subject && parsedDraft.body) {
          setDraft(parsedDraft)
          setEditedDraft(JSON.parse(JSON.stringify(parsedDraft)))
          setSuccess('Email draft generated successfully!')
        } else {
          setError('Failed to generate email draft. Please try again.')
        }
      } else {
        setError('Failed to generate email draft. Please try again.')
      }
    } catch (err) {
      setError('Error generating email draft. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSendEmail = async () => {
    if (!editedDraft) return

    setError(null)
    setSending(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Send the following email to: ${formState.recipients.join(', ')}
Subject: ${editedDraft.subject}
Body: ${editedDraft.body}

Please confirm the email has been sent successfully.`,
          agent_id: '6932aa721f3e985c1e35bee9'
        })
      })

      const data = await response.json()

      if (data.success) {
        setSuccess('Email sent successfully!')
        setFormState({
          recipients: [],
          recipientInput: '',
          context: '',
          selectedTone: 'Professional'
        })
        setDraft(null)
        setEditedDraft(null)
        setIsEditing(false)
      } else {
        setError('Failed to send email. Please try again.')
      }
    } catch (err) {
      setError('Error sending email. Please try again.')
      console.error(err)
    } finally {
      setSending(false)
    }
  }

  const handleClearForm = () => {
    setFormState({
      recipients: [],
      recipientInput: '',
      context: '',
      selectedTone: 'Professional'
    })
    setDraft(null)
    setEditedDraft(null)
    setError(null)
    setSuccess(null)
    setIsEditing(false)
  }

  const handleRegenerate = () => {
    setDraft(null)
    setEditedDraft(null)
    setIsEditing(false)
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Mail className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Email Composer</h1>
          </div>
          <p className="text-gray-600">AI-powered email composition and sending</p>
        </div>

        {/* Error & Success Alerts */}
        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-6 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">{success}</AlertDescription>
          </Alert>
        )}

        {/* Main Compose Card */}
        <Card className="mb-6 border-gray-200 shadow-sm">
          <CardHeader className="border-b border-gray-200 bg-white">
            <CardTitle className="text-xl">Compose Email</CardTitle>
            <CardDescription>Create a new professional email</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {/* Recipients Input */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Recipients
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {formState.recipients.map(email => (
                  <Badge
                    key={email}
                    variant="secondary"
                    className="flex items-center gap-1 py-1 px-3 bg-blue-100 text-blue-900 border-blue-200"
                  >
                    {email}
                    <button
                      onClick={() => handleRemoveRecipient(email)}
                      className="ml-1 hover:text-blue-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <Input
                type="email"
                placeholder="Enter email address and press Enter"
                value={formState.recipientInput}
                onChange={e =>
                  setFormState(prev => ({ ...prev, recipientInput: e.target.value }))
                }
                onKeyDown={handleAddRecipient}
                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                {formState.recipients.length} recipient{formState.recipients.length !== 1 ? 's' : ''} added
              </p>
            </div>

            {/* Context */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                What's this email about?
              </label>
              <Textarea
                placeholder="Describe the purpose of your email, key points you want to cover, or any specific details..."
                value={formState.context}
                onChange={e =>
                  setFormState(prev => ({ ...prev, context: e.target.value }))
                }
                rows={4}
                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 resize-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                {formState.context.length} character{formState.context.length !== 1 ? 's' : ''} (minimum 10)
              </p>
            </div>

            {/* Tone Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Email Tone
              </label>
              <div className="flex flex-wrap gap-2">
                {TONE_OPTIONS.map(tone => (
                  <button
                    key={tone.value}
                    onClick={() =>
                      setFormState(prev => ({ ...prev, selectedTone: tone.value }))
                    }
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      formState.selectedTone === tone.value
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    {tone.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Draft Button */}
            <Button
              onClick={handleDraftEmail}
              disabled={loading || formState.recipients.length === 0 || !formState.context.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Draft...
                </>
              ) : (
                'Draft Email'
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Preview Panel */}
        {draft && editedDraft && (
          <Card className="mb-6 border-gray-200 shadow-sm bg-gradient-to-b from-white to-gray-50">
            <CardHeader className="border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-xl">Email Preview</CardTitle>
                  <CardDescription>Review and edit before sending</CardDescription>
                </div>
                {!isEditing && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-2 px-3 py-1 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {isEditing ? (
                <div className="space-y-4">
                  {/* Editable Subject */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Subject
                    </label>
                    <Input
                      value={editedDraft.subject}
                      onChange={e =>
                        setEditedDraft(prev =>
                          prev ? { ...prev, subject: e.target.value } : null
                        )
                      }
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  {/* Editable Body */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Body
                    </label>
                    <Textarea
                      value={editedDraft.body}
                      onChange={e =>
                        setEditedDraft(prev =>
                          prev ? { ...prev, body: e.target.value } : null
                        )
                      }
                      rows={8}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 resize-none font-mono text-sm"
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      Word count: {editedDraft.body.split(/\s+/).filter(w => w.length > 0).length}
                    </p>
                  </div>

                  {/* Edit Actions */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      onClick={() => {
                        setIsEditing(false)
                      }}
                      className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 font-medium py-2 rounded-lg transition-colors"
                    >
                      Done Editing
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Subject Display */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Subject</p>
                    <p className="text-lg font-semibold text-gray-900">{editedDraft.subject}</p>
                  </div>

                  {/* Tone Badge */}
                  <div>
                    <Badge className="bg-blue-100 text-blue-900 border-blue-200">
                      {editedDraft.tone} Tone
                    </Badge>
                  </div>

                  {/* Body Display */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Message</p>
                    <div className="bg-white p-4 rounded-lg border border-gray-200">
                      <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {editedDraft.body}
                      </p>
                    </div>
                  </div>

                  {/* Word Count */}
                  <div className="flex justify-between items-center text-xs text-gray-500 border-t border-gray-200 pt-3">
                    <span>Word count: {editedDraft.body.split(/\s+/).filter(w => w.length > 0).length}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        {draft && editedDraft && !isEditing && (
          <div className="flex gap-3">
            <Button
              onClick={handleSendEmail}
              disabled={sending}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Email
                </>
              )}
            </Button>
            <Button
              onClick={handleRegenerate}
              disabled={sending}
              className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Regenerate
            </Button>
            <Button
              onClick={handleClearForm}
              disabled={sending}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 font-medium py-2 rounded-lg transition-colors"
            >
              Clear
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!draft && (
          <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
            <Mail className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600">Fill in the form above and click "Draft Email" to get started</p>
          </div>
        )}
      </div>
    </div>
  )
}
