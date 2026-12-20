"use client";

import * as React from "react";
import { Icon, Modal, type IconName } from "@/components/mingle-ui";
import PersonGallery from "./PersonGallery";
import { PersonAction, PersonPhoto, personTitle, type PersonCardData, type RelationStatus } from "./PersonCard";

export interface PersonDetailsModalProps {
  person: PersonCardData | null;
  photoUrl?: string | null;
  online?: boolean;
  status: RelationStatus;
  busy?: boolean;
  onLike: () => void;
  onChat: () => void;
  onClose: () => void;
  chatHref?: string;
  caption?: string;
  captionIcon?: IconName;
  /** Несколько фото: показывается галерея вместо одного фото */
  photos?: string[];
  photosLoading?: boolean;
  /** Свои кнопки внизу вместо стандартных */
  footer?: React.ReactNode;
}

/** Полная анкета: большое фото, всё описание и все интересы. На телефоне открывается на весь экран. */
export default function PersonDetailsModal({
  person,
  photoUrl,
  online = false,
  status,
  busy = false,
  onLike,
  onChat,
  onClose,
  chatHref,
  caption,
  captionIcon = "matches",
  photos,
  photosLoading = false,
  footer,
}: PersonDetailsModalProps) {
  return (
    <Modal
      open={!!person}
      onClose={onClose}
      title={person ? personTitle(person) : ""}
      size="lg"
      footer={
        person ? (
          <div className="w-full">
            {footer ?? (
              <PersonAction status={status} busy={busy} onLike={onLike} onChat={onChat} size="md" longChatLabel chatHref={chatHref} />
            )}
          </div>
        ) : undefined
      }
    >
      {person && (
        <div className="space-y-4 pb-2 sm:grid sm:grid-cols-[17rem_1fr] sm:items-start sm:gap-6 sm:space-y-0">
          <div className="aspect-[4/5] max-h-[52vh] w-full overflow-hidden rounded-[var(--mingle-radius-lg)] sm:max-h-none">
            {photos ? (
              <PersonGallery photos={photos} loading={photosLoading} name={person.name} />
            ) : (
              <PersonPhoto src={photoUrl} name={person.name} />
            )}
          </div>

          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
              {person.city && (
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="pin" size={16} />
                  {person.city}
                </span>
              )}
              {online && (
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[color:var(--mingle-online)]" />В сети
                </span>
              )}
              {caption && (
                <span className="inline-flex items-center gap-1.5">
                  <Icon name={captionIcon} size={16} />
                  {caption}
                </span>
              )}
              {person.is_verified && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[color:var(--mingle-info)]">
                  <Icon name="verified" size={16} />
                  Профиль подтверждён
                </span>
              )}
            </div>

            {person.bio && (
              <p className="whitespace-pre-line text-[length:var(--mingle-text-15)] leading-relaxed text-[color:var(--mingle-text-primary)]">
                {person.bio}
              </p>
            )}

            {person.interests && person.interests.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-[length:var(--mingle-text-13)] font-semibold uppercase tracking-wide text-[color:var(--mingle-text-muted)]">
                  Интересы
                </h3>
                <ul className="flex flex-wrap gap-1.5">
                  {person.interests.map((tag) => (
                    <li
                      key={tag}
                      className="rounded-full bg-[color:var(--mingle-primary-soft)] px-3 py-1.5 text-[length:var(--mingle-text-13)] font-semibold text-[color:var(--mingle-primary-text)]"
                    >
                      #{tag}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}