import type { ArtCardAccent, ArtCardAnimation, IconName } from '@omega-hub/ds'
import type { WikiTopic } from '@utils/wiki-topics'

type TopicLook = { accent: ArtCardAccent; icon: IconName; animation: ArtCardAnimation; art: string }

/** Each topic's accent, shared by its card and its articles, and how its card moves. */
export const TOPIC_LOOK: Record<WikiTopic, TopicLook> = {
  start: { accent: 'cyan', icon: 'download', animation: 'jump', art: '10% 80%' },
  meta: { accent: 'ember', icon: 'chart', animation: 'bob', art: '80% 20%' },
  formats: { accent: 'violet', icon: 'cards', animation: 'flip', art: '40% 60%' },
  support: { accent: 'azure', icon: 'info', animation: 'wobble', art: '90% 70%' },
}
