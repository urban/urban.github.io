import {
  EnvelopeSimpleIcon,
  GithubLogoIcon,
  LinkedinLogoIcon,
  XLogoIcon,
} from "@phosphor-icons/react/dist/ssr"
import { SITE, SOCIALS } from "../lib/consts"
import { Container } from "./Container"
import { Heading } from "./Heading"
import { Link } from "./NavLink"
import { Text } from "./Text"

const socialLabels = { github: "GitHub", linkedin: "LinkedIn", "twitter-x": "X" }
const socialIcons = { github: GithubLogoIcon, linkedin: LinkedinLogoIcon, "twitter-x": XLogoIcon }

const ContactSection = () => (
  <section className="contact-section" aria-labelledby="contact-title">
    <Container>
      <div className="contact-content">
        <Heading level={2} variant="section" id="contact-title">
          Let’s connect.
        </Heading>
        <div>
          <Text>
            If you want to get in touch about something or just say hi, reach out on social media or
            send me an email.
          </Text>
          <ul className="contact-links" aria-label="Contact and social links">
            {SOCIALS.map(({ name, href }) => {
              const Icon = socialIcons[name]
              const label = `${SITE.name} on ${socialLabels[name]}`
              return (
                <li key={name}>
                  <Link href={href} variant="subtle" aria-label={label} title={label}>
                    <Icon size={21} aria-hidden="true" />
                  </Link>
                  <span aria-hidden="true">/</span>
                </li>
              )
            })}
            <li>
              <Link
                href={`mailto:${SITE.email}`}
                variant="subtle"
                aria-label={`Email ${SITE.name}`}
                title={`Email ${SITE.name}`}
              >
                <EnvelopeSimpleIcon size={21} aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </Container>
  </section>
)

export { ContactSection }
