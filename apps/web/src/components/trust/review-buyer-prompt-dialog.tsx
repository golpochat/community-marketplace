'use client';

import { useEffect, useState } from 'react';

import { Dialog, Input, Label } from '@community-marketplace/ui';
import { Star } from 'lucide-react';

import { trustService } from '@/services/trust.service';

interface ReviewBuyerPromptDialogProps {
  open: boolean;
  listingId: string;
  buyerId: string;
  buyerName?: string;
  onSubmitted?: () => void;
  onClose: () => void;
}

export function ReviewBuyerPromptDialog({
  open,
  listingId,
  buyerId,
  buyerName,
  onSubmitted,
  onClose,
}: ReviewBuyerPromptDialogProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setRating(0);
      setComment('');
      setError(null);
    }
  }, [open, listingId, buyerId]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !submitting) onClose();
      }}
      title="Rate this buyer"
      description={`How was your experience${buyerName ? ` with ${buyerName}` : ''}?`}
      confirmLabel={submitting ? 'Submitting…' : 'Submit review'}
      cancelLabel="Later"
      confirmLoading={submitting}
      confirmDisabled={rating < 1}
      closeOnConfirm={false}
      onConfirm={() => {
        if (rating < 1) {
          setError('Please select a star rating.');
          return;
        }
        setSubmitting(true);
        setError(null);
        void trustService
          .createBuyerReview({
            listingId,
            buyerId,
            rating,
            comment: comment.trim() || undefined,
          })
          .then(() => {
            onSubmitted?.();
            onClose();
          })
          .catch(() => {
            setError('Could not submit your review. Please try again.');
          })
          .finally(() => {
            setSubmitting(false);
          });
      }}
    >
      <div className="flex gap-1" role="group" aria-label="Star rating">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setRating(value);
              setError(null);
            }}
            className="rounded p-1 transition-colors hover:bg-muted/50"
            aria-label={`${value} star${value === 1 ? '' : 's'}`}
          >
            <Star
              className={`h-7 w-7 ${value <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`}
              aria-hidden
            />
          </button>
        ))}
      </div>

      <div className="mt-4">
        <Label htmlFor="buyer-review-comment">Comment (optional)</Label>
        <Input
          id="buyer-review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share details about this buyer…"
          className="mt-1.5"
        />
      </div>

      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
    </Dialog>
  );
}
