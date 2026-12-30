--
-- PostgreSQL database dump
--

\restrict lIwtFohn11XvbsmY4PVCmRb5d3hOjX12CwRNWadXLX93t8hSEQ2vJaBRl53AotG

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: machines; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.machines (
    machine_id integer NOT NULL,
    machine_name character varying(100),
    machine_type character varying(100),
    status character varying(50),
    temperature double precision,
    health_score integer
);


--
-- Name: machines_machine_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.machines_machine_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: machines_machine_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.machines_machine_id_seq OWNED BY public.machines.machine_id;


--
-- Name: prediction_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.prediction_history (
    prediction_id integer NOT NULL,
    machine_id integer,
    machine_name character varying(255),
    failure_probability double precision,
    risk_level character varying(50),
    prediction_result character varying(255),
    recommendation text,
    prediction_time timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: prediction_history_prediction_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.prediction_history_prediction_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: prediction_history_prediction_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.prediction_history_prediction_id_seq OWNED BY public.prediction_history.prediction_id;


--
-- Name: recovery_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recovery_history (
    recovery_id integer NOT NULL,
    machine_id integer NOT NULL,
    machine_name character varying(100) NOT NULL,
    recovery_status character varying(50) NOT NULL,
    recovery_time timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    recovery_notes text
);


--
-- Name: recovery_history_recovery_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.recovery_history_recovery_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: recovery_history_recovery_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.recovery_history_recovery_id_seq OWNED BY public.recovery_history.recovery_id;


--
-- Name: temperature_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.temperature_history (
    reading_id integer NOT NULL,
    machine_id integer,
    temperature double precision NOT NULL,
    recorded_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: temperature_history_reading_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.temperature_history_reading_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: temperature_history_reading_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.temperature_history_reading_id_seq OWNED BY public.temperature_history.reading_id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    user_id integer NOT NULL,
    full_name character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    hashed_password character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_user_id_seq OWNED BY public.users.user_id;


--
-- Name: machines machine_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.machines ALTER COLUMN machine_id SET DEFAULT nextval('public.machines_machine_id_seq'::regclass);


--
-- Name: prediction_history prediction_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prediction_history ALTER COLUMN prediction_id SET DEFAULT nextval('public.prediction_history_prediction_id_seq'::regclass);


--
-- Name: recovery_history recovery_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recovery_history ALTER COLUMN recovery_id SET DEFAULT nextval('public.recovery_history_recovery_id_seq'::regclass);


--
-- Name: temperature_history reading_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.temperature_history ALTER COLUMN reading_id SET DEFAULT nextval('public.temperature_history_reading_id_seq'::regclass);


--
-- Name: users user_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN user_id SET DEFAULT nextval('public.users_user_id_seq'::regclass);


--
-- Name: machines machines_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.machines
    ADD CONSTRAINT machines_pkey PRIMARY KEY (machine_id);


--
-- Name: prediction_history prediction_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prediction_history
    ADD CONSTRAINT prediction_history_pkey PRIMARY KEY (prediction_id);


--
-- Name: recovery_history recovery_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recovery_history
    ADD CONSTRAINT recovery_history_pkey PRIMARY KEY (recovery_id);


--
-- Name: temperature_history temperature_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.temperature_history
    ADD CONSTRAINT temperature_history_pkey PRIMARY KEY (reading_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- Name: prediction_history prediction_history_machine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prediction_history
    ADD CONSTRAINT prediction_history_machine_id_fkey FOREIGN KEY (machine_id) REFERENCES public.machines(machine_id);


--
-- Name: temperature_history temperature_history_machine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.temperature_history
    ADD CONSTRAINT temperature_history_machine_id_fkey FOREIGN KEY (machine_id) REFERENCES public.machines(machine_id);


--
-- PostgreSQL database dump complete
--

\unrestrict lIwtFohn11XvbsmY4PVCmRb5d3hOjX12CwRNWadXLX93t8hSEQ2vJaBRl53AotG

