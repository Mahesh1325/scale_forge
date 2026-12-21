import { Icon } from './icon'

export function Help({ topic, label }: { topic: string; label: string }) {
  return <a className="help" href={'/learn#' + topic} target="_blank"
    aria-label={'Learn about ' + label + ' (new tab)'} title={'Learn about ' + label + ' (new tab)'}>
    <Icon name="help" size={17} />
  </a>
}
