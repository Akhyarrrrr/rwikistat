import React, { useEffect, useState } from "react";
import { UserAuth } from "@/app/context/authContext";
import GlobalStyles from "@mui/joy/GlobalStyles";
import Avatar from "@mui/joy/Avatar";
import Box from "@mui/joy/Box";
import Button from "@mui/joy/Button";
import Card from "@mui/joy/Card";
import Chip from "@mui/joy/Chip";
import Divider from "@mui/joy/Divider";
import IconButton from "@mui/joy/IconButton";
import Input from "@mui/joy/Input";
import LinearProgress from "@mui/joy/LinearProgress";
import List from "@mui/joy/List";
import ListItem from "@mui/joy/ListItem";
import ListItemButton, { listItemButtonClasses } from "@mui/joy/ListItemButton";
import ListItemContent from "@mui/joy/ListItemContent";
import Typography from "@mui/joy/Typography";
import Sheet from "@mui/joy/Sheet";
import Stack from "@mui/joy/Stack";
import { SearchRounded as SearchRoundedIcon } from "@mui/icons-material";
import { Terminal as TerminalIcon } from "@mui/icons-material";
import { PeopleAlt as PeopleAltIcon } from "@mui/icons-material";
import { DashboardRounded as DashboardRoundedIcon } from "@mui/icons-material";
import { ShoppingCartRounded as ShoppingCartRoundedIcon } from "@mui/icons-material";
import { AssignmentRounded as AssignmentRoundedIcon } from "@mui/icons-material";
import { QuestionAnswerRounded as QuestionAnswerRoundedIcon } from "@mui/icons-material";
import { GroupRounded as GroupRoundedIcon } from "@mui/icons-material";
import { SupportRounded as SupportRoundedIcon } from "@mui/icons-material";
import { AccountCircle as AccountCircleIcon } from "@mui/icons-material";
import { CloseRounded as CloseRoundedIcon } from "@mui/icons-material";
import { LogoutRounded as LogoutRoundedIcon } from "@mui/icons-material";
import { BrightnessAutoRounded as BrightnessAutoRoundedIcon } from "@mui/icons-material";
import { KeyboardArrowDown as KeyboardArrowDownIcon } from "@mui/icons-material";
import { LibraryBooks as LibraryBooksIcon } from "@mui/icons-material";
import { Verified as VerifiedIcon } from "@mui/icons-material";
import { Sms as SmsIcon } from "@mui/icons-material";
import Image from "@/components/MediaImage";
import RwikiLogo from "@/public/logo-horizontal.png";
import { History as HistoryIcon } from "@mui/icons-material";
import config from "@/config.js";
import ColorSchemeToggle from "./ColorSchemeToggle";
import { closeSidebar } from "@/components/utils";
import { MdVerified } from "react-icons/md";
import { SupervisorAccount as SupervisorAccountIcon } from "@mui/icons-material";

function Toggler({
  defaultExpanded = false,
  renderToggle,
  children,
}: {
  defaultExpanded?: boolean;
  children: React.ReactNode;
  renderToggle: (params: {
    open: boolean;
    setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  }) => React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultExpanded);
  return (
    <React.Fragment>
      {renderToggle({ open, setOpen })}
      <Box
        sx={{
          display: "grid",
          gridTemplateRows: open ? "1fr" : "0fr",
          transition: "0.2s ease",
          "& > *": {
            overflow: "hidden",
          },
        }}
      >
        {children}
      </Box>
    </React.Fragment>
  );
}

export default function Sidebar() {
  const { user, profile: detailUser, loading, isAdmin, logOut } = UserAuth();
  const photoURL = user?.photoURL || "/avatar-test.png";

  const handleSignOut = async () => {
    try {
      await logOut();
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <Sheet
      className="Sidebar"
      sx={{
        position: {
          xs: "fixed",
          md: "sticky",
        },
        transform: {
          xs: "translateX(calc(100% * (var(--SideNavigation-slideIn, 0) - 1)))",
          md: "none",
        },
        transition: "transform 0.4s, width 0.4s",
        zIndex: 10000,
        height: "100dvh",
        width: "var(--Sidebar-width)",
        top: 0,
        p: 2,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        gap: 2,
        borderRight: "1px solid",
        borderColor: "divider",
      }}
    >
      <GlobalStyles
        styles={(theme) => ({
          ":root": {
            "--Sidebar-width": "220px",
            [theme.breakpoints.up("lg")]: {
              "--Sidebar-width": "240px",
            },
          },
        })}
      />
      <Box
        className="Sidebar-overlay"
        sx={{
          position: "fixed",
          zIndex: 9998,
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          opacity: "var(--SideNavigation-slideIn)",
          backgroundColor: "var(--joy-palette-background-backdrop)",
          transition: "opacity 0.4s",
          transform: {
            xs: "translateX(calc(100% * (var(--SideNavigation-slideIn, 0) - 1) + var(--SideNavigation-slideIn, 0) * var(--Sidebar-width, 0px)))",
            lg: "translateX(-100%)",
          },
        }}
        onClick={() => closeSidebar()}
      />
      <Box
        sx={{
          display: "flex",
          gap: 1,
          alignItems: "center",
          marginLeft: 3,
          marginTop: 2,
        }}
      >
        <Image src={RwikiLogo} alt={"Rwikistat Icon"} width={128} height={40} />
      </Box>
      <Box
        sx={{
          minHeight: 0,
          overflow: "hidden auto",
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          [`& .${listItemButtonClasses.root}`]: {
            gap: 1.5,
          },
        }}
      >
        <List
          size="sm"
          sx={{
            gap: 0.3,
            "--List-nestedInsetStart": "30px",
            "--ListItem-radius": (theme) => theme.vars.radius.sm,
            marginTop: 3,
          }}
        >
          <ListItem>
            <ListItemButton role="menuitem" component="a" href="/compiler">
              <IconButton size="md">
                <TerminalIcon />
              </IconButton>
              <ListItemContent>
                <Typography className="font-poppins" level="title-sm">
                  R Compiler
                </Typography>
              </ListItemContent>
            </ListItemButton>
          </ListItem>

          <ListItem>
            <ListItemButton role="menuitem" component="a" href="/modul">
              <IconButton>
                <LibraryBooksIcon />
              </IconButton>
              <ListItemContent>
                <Typography className="font-poppins" level="title-sm">
                  Modul
                </Typography>
              </ListItemContent>
            </ListItemButton>
          </ListItem>

          <ListItem>
            <ListItemButton role="menuitem" component="a" href="/forum">
              <IconButton>
                <QuestionAnswerRoundedIcon />
              </IconButton>
              <ListItemContent>
                <Typography className="font-poppins" level="title-sm">
                  Forum
                </Typography>
              </ListItemContent>
            </ListItemButton>
          </ListItem>

          <ListItem>
            <ListItemButton role="menuitem" component="a" href="/chatbot">
              <IconButton>
                <SmsIcon />
              </IconButton>
              <ListItemContent>
                <Typography className="font-poppins" level="title-sm">
                  Chat Bot
                </Typography>
              </ListItemContent>
            </ListItemButton>
          </ListItem>

          {user && isAdmin === true && (
            <ListItem>
              <ListItemButton role="menuitem" component="a" href="/verified">
                <IconButton>
                  <SupervisorAccountIcon />
                </IconButton>
                <ListItemContent>
                  <Typography className="font-poppins" level="title-sm">
                    Manage User
                  </Typography>
                </ListItemContent>
              </ListItemButton>
            </ListItem>
          )}

          {/* <ListItem>
            <ListItemButton role="menuitem" component="a" href="/riwayat">
              <IconButton>
                <HistoryIcon />
              </IconButton>
              <ListItemContent>
                <Typography level="title-sm">Riwayat Gambar</Typography>
              </ListItemContent>
            </ListItemButton>
          </ListItem> */}

          <ListItem>
            <ListItemButton role="menuitem" component="a" href="/profile">
              <IconButton>
                <AccountCircleIcon />
              </IconButton>
              <ListItemContent>
                <Typography className="font-poppins" level="title-sm">
                  Profile
                </Typography>
              </ListItemContent>
            </ListItemButton>
          </ListItem>
        </List>

        <List
          size="sm"
          sx={{
            mt: "auto",
            flexGrow: 0,
            "--ListItem-radius": (theme) => theme.vars.radius.sm,
            "--List-gap": "8px",
            mb: 2,
          }}
        ></List>
      </Box>
      <Divider />
      {loading ? null : !user ? (
        ""
      ) : (
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
          <Image
            src={photoURL}
            alt="profile"
            width={30}
            height={30}
            className="rounded-full"
          />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <div className="flex items-center">
              <p className="-mt-1 text-base font-medium text-gray-900">
                {user.displayName}
              </p>
              {detailUser?.verified ? (
                <MdVerified size={18} className="mb-1 ml-1 text-[#00726B]" />
              ) : (
                ""
              )}
            </div>
            <Typography level="body-xs">{detailUser?.email}</Typography>
            {/* <Typography level="body-xs">{isAdmin}</Typography> */}
          </Box>
          <IconButton size="sm" variant="plain" color="neutral">
            <LogoutRoundedIcon onClick={handleSignOut} />
          </IconButton>
        </Box>
      )}
    </Sheet>
  );
}
